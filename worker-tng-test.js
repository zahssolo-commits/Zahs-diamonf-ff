const ALLOWED_ORIGIN = "https://zahssolo-commits.github.io";

const PACKAGES = {
  "100": { name: "100 Diamonds", price: 300 },
  "310": { name: "310 Diamonds", price: 900 },
  "520": { name: "520 Diamonds", price: 1500 },
  "1060": { name: "1060 Diamonds", price: 3000 },
  "2180": { name: "2180 Diamonds", price: 6000 },
  "5600": { name: "5600 Diamonds", price: 15000 }
};

function json(data, status = 200, origin = "") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Cache-Control": "no-store"
    }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (origin !== ALLOWED_ORIGIN) {
      return json({ success: false, message: "Origin not allowed" }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
        }
      });
    }

    const url = new URL(request.url);

    try {
      if (url.pathname === "/health" && request.method === "GET") {
        return json({
          success: true,
          app: "ZAHS STORE TNG TEST",
          mode: "TEST_ONLY"
        }, 200, origin);
      }

      if (url.pathname === "/tng/create-order" && request.method === "POST") {
        const body = await request.json();
        const uid = String(body.uid || "").trim();
        const email = String(body.email || "").trim();
        const packageId = String(body.packageId || "");

        if (!/^\\d{8,12}$/.test(uid)) {
          return json({ success: false, message: "UID tidak sah" }, 400, origin);
        }
        if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
          return json({ success: false, message: "Email tidak sah" }, 400, origin);
        }

        const pack = PACKAGES[packageId];
        if (!pack) {
          return json({ success: false, message: "Pakej tidak sah" }, 400, origin);
        }

        const reference = "ZTN-" + crypto.randomUUID();
        const order = {
          reference, uid, email, packageId,
          packageName: pack.name,
          amount: pack.price,
          paymentMethod: "TNG_MANUAL",
          paymentStatus: "WAITING_PAYMENT",
          topupStatus: "NOT_STARTED",
          createdAt: new Date().toISOString()
        };

        await env.ZAHS_ORDERS.put("tng:" + reference, JSON.stringify(order));
        return json({
          success: true,
          message: "Pesanan ujian berjaya dibuat",
          order
        }, 201, origin);
      }

      if (url.pathname.startsWith("/tng/admin/")) {
        const supplied = request.headers.get("Authorization") || "";
        const expected = env.TNG_ADMIN_SECRET;
        if (!expected || supplied !== "Bearer " + expected) {
          return json({ success: false, message: "Unauthorized" }, 401, origin);
        }

        if (url.pathname === "/tng/admin/orders" && request.method === "GET") {
          const page = await env.ZAHS_ORDERS.list({
            prefix: "tng:",
            limit: 1000,
            cursor: url.searchParams.get("cursor") || undefined
          });
          const orders = await Promise.all(page.keys.map(async item => {
            const saved = await env.ZAHS_ORDERS.get(item.name);
            if (!saved) return null;
            try { return JSON.parse(saved); } catch { return null; }
          }));
          orders.sort((a, b) => String(b?.createdAt || "").localeCompare(String(a?.createdAt || "")));
          return json({
            success: true,
            orders: orders.filter(Boolean),
            listComplete: page.list_complete,
            cursor: page.cursor || null
          }, 200, origin);
        }

        if (url.pathname === "/tng/admin/order" && request.method === "GET") {
          const reference = url.searchParams.get("reference");
          if (!reference) {
            return json({ success: false, message: "Reference diperlukan" }, 400, origin);
          }
          const saved = await env.ZAHS_ORDERS.get("tng:" + reference);
          if (!saved) {
            return json({ success: false, message: "Pesanan tidak dijumpai" }, 404, origin);
          }
          return json({ success: true, order: JSON.parse(saved) }, 200, origin);
        }

        if ((url.pathname === "/tng/admin/approve" || url.pathname === "/tng/admin/reject") && request.method === "POST") {
          const body = await request.json();
          const reference = String(body.reference || "").trim();
          if (!reference || !/^ZTN-[a-f0-9-]{36}$/i.test(reference)) {
            return json({ success: false, message: "Reference tidak sah" }, 400, origin);
          }

          const orderKey = "tng:" + reference;
          const saved = await env.ZAHS_ORDERS.get(orderKey);
          if (!saved) {
            return json({ success: false, message: "Pesanan tidak dijumpai" }, 404, origin);
          }

          const order = JSON.parse(saved);
          if (order.paymentStatus !== "WAITING_PAYMENT") {
            return json({
              success: false,
              message: "Pesanan bukan lagi menunggu pembayaran"
            }, 409, origin);
          }

          if (url.pathname === "/tng/admin/approve") {
            order.paymentStatus = "APPROVED_PENDING_TOPUP";
            order.approvedAt = new Date().toISOString();
            order.topupStatus = "NOT_STARTED";
          } else {
            order.paymentStatus = "REJECTED";
            order.rejectedAt = new Date().toISOString();
          }

          await env.ZAHS_ORDERS.put(orderKey, JSON.stringify(order));
          return json({
            success: true,
            message: url.pathname.endsWith("/approve")
              ? "Pembayaran direkodkan untuk ujian. Top-up belum dijalankan."
              : "Pesanan ditolak dalam mod ujian.",
            order
          }, 200, origin);
        }
      }

      return json({ success: false, message: "Endpoint not found" }, 404, origin);
    } catch (error) {
      return json({ success: false, message: "Ralat server" }, 500, origin);
    }
  }
};

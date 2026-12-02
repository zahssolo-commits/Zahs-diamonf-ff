const ALLOWED_ORIGIN = "https://zahssolo-commits.github.io";

const CHECKOUT_HTML = "<!doctype html>\n<html lang=\"ms\">\n<head>\n<meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>ZAHS STORE | Pembayaran Manual (Ujian)</title>\n<style>\n*{box-sizing:border-box}body{margin:0;background:#080808;color:#f5f1e7;font:16px Arial,sans-serif}\nmain{max-width:720px;margin:auto;padding:18px}.panel{background:#111;border:1px solid #806326;border-radius:16px;padding:18px;margin:16px 0}\nh1,h2,label{color:#e9c568}input,button,select{width:100%;padding:13px;margin:7px 0;border-radius:9px}\ninput,select{background:#080808;color:white;border:1px solid #806326}button{background:#d8b451;color:#080808;border:0;font-weight:bold;cursor:pointer}\nbutton:disabled{opacity:.5;cursor:not-allowed}.qr{display:block;width:min(100%,360px);margin:18px auto;background:white;padding:8px;border-radius:10px}\n.note{background:#241d10;border:1px solid #9b792e;padding:12px;border-radius:9px;line-height:1.5}\n.small{color:#bbb;font-size:13px;line-height:1.5}.hidden{display:none}#message{white-space:pre-wrap;margin:10px 0}\n</style></head>\n<body><main>\n<div class=\"panel\">\n<h1>✦ ZAHS STORE</h1><h2>Pembayaran TNG / DuitNow QR</h2>\n<p class=\"small\">MOD UJIAN SAHAJA. Pesanan dan resit disimpan pada Worker TEST. Admin perlu menyemak transaksi sebenar dalam TNG Merchant. Tiada top-up automatik.</p>\n<label>UID Free Fire</label><input id=\"uid\" inputmode=\"numeric\" maxlength=\"12\" placeholder=\"Masukkan UID\">\n<label>Email</label><input id=\"email\" type=\"email\" placeholder=\"Email pelanggan\">\n<label>Pakej diamond</label>\n<select id=\"pack\">\n<option value=\"100\">100 Diamonds — RM3.00</option>\n<option value=\"310\">310 Diamonds — RM9.00</option>\n<option value=\"520\">520 Diamonds — RM15.00</option>\n<option value=\"1060\">1,060 Diamonds — RM30.00</option>\n<option value=\"2180\">2,180 Diamonds — RM60.00</option>\n<option value=\"5600\">5,600 Diamonds — RM150.00</option>\n</select>\n<button id=\"create\">TERUSKAN PEMBAYARAN</button>\n<div id=\"message\" class=\"small\" role=\"status\"></div>\n</div>\n<section id=\"pay\" class=\"panel hidden\">\n<h2>Imbas QR untuk bayar</h2><div id=\"details\"></div>\n<div class=\"note\"><b>NOTIS PEMBAYARAN</b><br>Nama penerima DuitNow QR akan dipaparkan sebagai nama penuh pemilik akaun TNG Merchant, bukan ZAHS STORE. Sila pastikan nama penerima adalah betul sebelum mengesahkan pembayaran.</div>\n<img class=\"qr\" src=\"https://raw.githubusercontent.com/zahssolo-commits/Zahs-diamonf-ff/tng-manual-payment-draft/zahs-store-duitnow-qr.png\" alt=\"QR DuitNow Merchant\">\n<p class=\"small\">Sila bayar jumlah tepat seperti tertera. Selepas membayar, muat naik gambar resit di bawah. Admin akan menyemak transaksi sebenar dalam TNG Merchant.</p>\n<label>Gambar resit (JPG, PNG atau WebP; maksimum 5 MB)</label><input id=\"receipt\" type=\"file\" accept=\"image/jpeg,image/png,image/webp\">\n<button id=\"upload\" disabled>MUAT NAIK RESIT</button>\n<div id=\"uploadMessage\" class=\"small\" role=\"status\">Belum pilih resit.</div>\n<button id=\"sendWA\" disabled>HANTAR MAKLUMAT KE WHATSAPP ADMIN</button>\n</section>\n</main>\n<script>\nconst API=\"https://zahs-store-tng-test.zahssolo.workers.dev\";\nconst ADMIN=\"601127804867\";\nlet currentOrder=null,uploaded=false;\nconst el=id=>document.getElementById(id);\nfunction say(id,text,error=false){el(id).textContent=text;el(id).style.color=error?\"#ff9292\":\"#bbb\"}\nfunction money(cents){return \"RM \"+(Number(cents)/100).toFixed(2)}\nel(\"create\").addEventListener(\"click\",async()=>{\n const uid=el(\"uid\").value.trim(),email=el(\"email\").value.trim(),packageId=el(\"pack\").value;\n if(!/^\\d{8,12}$/.test(uid)){say(\"message\",\"UID mesti 8 hingga 12 digit.\",true);return}\n if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)){say(\"message\",\"Masukkan email yang sah.\",true);return}\n el(\"create\").disabled=true;say(\"message\",\"Sedang mencipta pesanan…\");\n try{\n  const response=await fetch(API+\"/tng/create-order\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({uid,email,packageId})});\n  const data=await response.json();\n  if(!response.ok||!data.success)throw new Error(data.message||\"Pesanan gagal dibuat.\");\n  currentOrder=data.order;uploaded=false;\n  el(\"details\").innerHTML=\"<p>No. pesanan: <b>\"+currentOrder.reference+\"</b><br>UID: <b>\"+currentOrder.uid+\"</b><br>Pakej: <b>\"+currentOrder.packageName+\"</b><br>Jumlah: <b>\"+money(currentOrder.amount)+\"</b><br>Status: <b>MENUNGGU PEMBAYARAN</b></p>\";\n  el(\"pay\").classList.remove(\"hidden\");el(\"receipt\").value=\"\";el(\"upload\").disabled=true;el(\"sendWA\").disabled=true;\n  say(\"message\",\"Pesanan berjaya dibuat. Sila buat pembayaran menggunakan QR.\");\n  el(\"pay\").scrollIntoView({behavior:\"smooth\"});\n }catch(error){say(\"message\",error.message||\"Ralat sambungan.\",true)}\n finally{el(\"create\").disabled=false}\n});\nel(\"receipt\").addEventListener(\"change\",()=>{\n const file=el(\"receipt\").files[0];uploaded=false;el(\"sendWA\").disabled=true;\n if(!file){el(\"upload\").disabled=true;say(\"uploadMessage\",\"Belum pilih resit.\");return}\n const allowed=[\"image/jpeg\",\"image/png\",\"image/webp\"];\n if(!allowed.includes(file.type)||file.size>5*1024*1024){el(\"upload\").disabled=true;say(\"uploadMessage\",\"Pilih JPG, PNG atau WebP dengan saiz maksimum 5 MB.\",true);return}\n el(\"upload\").disabled=false;say(\"uploadMessage\",\"Fail dipilih: \"+file.name);\n});\nel(\"upload\").addEventListener(\"click\",async()=>{\n const file=el(\"receipt\").files[0];if(!currentOrder||!file)return;\n const form=new FormData();form.append(\"reference\",currentOrder.reference);form.append(\"receipt\",file,file.name);\n el(\"upload\").disabled=true;say(\"uploadMessage\",\"Sedang memuat naik resit…\");\n try{\n  const response=await fetch(API+\"/tng/upload-receipt\",{method:\"POST\",body:form});\n  const data=await response.json();\n  if(!response.ok||!data.success)throw new Error(data.message||\"Muat naik gagal.\");\n  uploaded=true;el(\"sendWA\").disabled=false;\n  say(\"uploadMessage\",\"Resit berjaya disimpan secara private. Admin masih perlu mengesahkan pembayaran dalam TNG Merchant.\");\n }catch(error){say(\"uploadMessage\",error.message||\"Muat naik gagal.\",true);el(\"upload\").disabled=false}\n});\nel(\"sendWA\").addEventListener(\"click\",()=>{\n if(!currentOrder||!uploaded)return;\n const msg=\"ZAHS STORE - BUKTI PEMBAYARAN\\nReference: \"+currentOrder.reference+\"\\nUID: \"+currentOrder.uid+\"\\nEmail: \"+currentOrder.email+\"\\nPakej: \"+currentOrder.packageName+\"\\nJumlah: \"+money(currentOrder.amount)+\"\\nResit telah dimuat naik ke sistem. Sila semak transaksi dalam TNG Merchant.\";\n window.open(\"https://wa.me/\"+ADMIN+\"?text=\"+encodeURIComponent(msg),\"_blank\");\n});\n</script></body></html>";

const ADMIN_HTML = "<!doctype html>\n<html lang=\"ms\">\n<head>\n<meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>ZAHS STORE | Admin TNG TEST</title>\n<style>\n*{box-sizing:border-box}body{margin:0;background:#080808;color:#eee;font:15px Arial,sans-serif}\nheader{padding:22px;border-bottom:1px solid #806326;background:#111}main{max-width:1100px;margin:auto;padding:20px}\nh1,h2{color:#e9c568;margin:0 0 10px}.muted{color:#aaa;font-size:13px;line-height:1.5}\n.notice{padding:13px;border:1px solid #a67c25;background:#241d10;border-radius:10px;margin:16px 0;line-height:1.5}\n.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:18px 0}\n.card,.panel{background:#121212;border:1px solid #5c4820;border-radius:12px;padding:16px}\n.num{font-size:26px;color:#e9c568;font-weight:bold;margin-top:8px}\n.controls{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}input,select,button{padding:11px;border-radius:8px;border:1px solid #6e5727;background:#090909;color:#eee}\nbutton{cursor:pointer;background:#d8b451;color:#111;font-weight:bold;border:0}button.reject{background:#4a2424;color:#fff}button:disabled{opacity:.4;cursor:not-allowed}\ntable{width:100%;border-collapse:collapse;min-width:850px}th,td{text-align:left;padding:12px;border-bottom:1px solid #333;vertical-align:top}th{color:#e9c568}\n.tablewrap{overflow:auto}.tag{padding:5px 8px;border-radius:20px;background:#333;font-size:12px}.pending{color:#f2ca69}.approved{color:#7bd89a}.rejected{color:#ff9292}\n.actions{display:flex;gap:6px;flex-wrap:wrap}.smallbtn{padding:8px 10px;font-size:12px}\n.details{margin-top:10px;padding:12px;border:1px solid #5c4820;border-radius:9px;background:#0b0b0b;line-height:1.7}.details b{color:#e9c568}.detailgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px}.detailitem{overflow-wrap:anywhere}\n#message{margin:12px 0;white-space:pre-wrap}.hidden{display:none}\n@media(max-width:600px){main{padding:12px}header{padding:16px}}\n</style></head>\n<body>\n<header><h1>✦ ZAHS STORE</h1><div class=\"muted\">ADMIN DASHBOARD · TNG TEST</div></header>\n<main>\n<div class=\"notice\"><b>MOD UJIAN SAHAJA — BUKAN PRODUKSI</b><br>Dashboard membaca pesanan dan resit private daripada Worker TEST. Admin wajib menyemak transaksi sebenar dalam TNG Merchant. Lulus/Tolak hanya merekodkan status ujian; tiada top-up Free Fire dijalankan.</div>\n<section class=\"panel\">\n<h2>Akses admin ujian</h2>\n<p class=\"muted\">Masukkan TNG_ADMIN_SECRET yang disimpan sebagai Secret pada Worker TEST. Secret hanya disimpan sementara dalam memori tab ini dan tidak dimasukkan ke dalam fail.</p>\n<div class=\"controls\">\n<input id=\"secret\" type=\"password\" autocomplete=\"off\" placeholder=\"TNG_ADMIN_SECRET\" style=\"flex:1;min-width:230px\">\n<button id=\"connect\">Sambung</button><button id=\"logout\" class=\"reject\" disabled>Log keluar</button>\n</div><div id=\"message\" class=\"muted\" role=\"status\">Belum disambungkan.</div>\n</section>\n<section id=\"dashboard\" class=\"hidden\">\n<section class=\"stats\">\n<div class=\"card\"><div class=\"muted\">Jumlah pesanan</div><div class=\"num\" id=\"total\">0</div></div>\n<div class=\"card\"><div class=\"muted\">Menunggu pembayaran</div><div class=\"num pending\" id=\"pending\">0</div></div>\n<div class=\"card\"><div class=\"muted\">Diluluskan (ujian)</div><div class=\"num approved\" id=\"approved\">0</div></div>\n<div class=\"card\"><div class=\"muted\">Ditolak (ujian)</div><div class=\"num rejected\" id=\"rejected\">0</div></div>\n</section>\n<section class=\"panel\">\n<h2>Pesanan pelanggan</h2>\n<div class=\"controls\">\n<input id=\"search\" placeholder=\"Cari reference / UID\">\n<select id=\"filter\"><option value=\"ALL\">Semua status</option><option value=\"WAITING_PAYMENT\">Menunggu pembayaran</option><option value=\"APPROVED_PENDING_TOPUP\">Diluluskan (ujian)</option><option value=\"REJECTED\">Ditolak</option></select>\n<button id=\"refresh\">Muat semula</button>\n</div>\n<div class=\"tablewrap\"><table><thead><tr><th>Reference</th><th>UID / Pakej</th><th>Jumlah</th><th>Email</th><th>Status</th><th>Tindakan</th></tr></thead><tbody id=\"rows\"></tbody></table></div>\n<div id=\"detailPanel\" class=\"details hidden\" aria-live=\"polite\"></div><div id=\"receiptPanel\" class=\"details hidden\"><b>Resit pembayaran</b><p id=\"receiptStatus\" class=\"muted\"></p><img id=\"receiptImage\" alt=\"Resit pelanggan\" style=\"display:block;max-width:100%;max-height:650px;margin-top:10px;border-radius:8px\"></div>\n</section>\n</section>\n<footer class=\"muted\">ZAHS STORE · Branch ujian sahaja. Semak transaksi sebenar dalam TNG Merchant sebelum meluluskan sebarang pembayaran. Screenshot resit sahaja bukan bukti pembayaran.</footer>\n</main>\n<script>\nconst API = \"https://zahs-store-tng-test.zahssolo.workers.dev\";\nlet adminSecret = \"\";\nlet orders = [];\n\nfunction el(id){return document.getElementById(id)}\nfunction escapeHtml(value){\n return String(value ?? \"\").replace(/[&<>\"']/g, ch => ({\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",'\"':\"&quot;\",\"'\":\"&#39;\"}[ch]));\n}\nfunction money(cents){return \"RM \" + (Number(cents || 0)/100).toFixed(2)}\nfunction statusLabel(status){\n return ({\n  WAITING_PAYMENT:\"MENUNGGU PEMBAYARAN\",\n  APPROVED_PENDING_TOPUP:\"DILULUSKAN (UJIAN)\",\n  REJECTED:\"DITOLAK\",\n  PAID:\"DIBAYAR\"\n })[status] || status || \"—\";\n}\nfunction setMessage(text,isError=false){\n el(\"message\").textContent=text;\n el(\"message\").style.color=isError?\"#ff9292\":\"#aaa\";\n}\nasync function api(path,options={}){\n const response=await fetch(API+path,{\n  ...options,\n  headers:{\n   ...(options.headers||{}),\n   Authorization:\"Bearer \"+adminSecret\n  },\n  cache:\"no-store\"\n });\n let data={};\n try{data=await response.json()}catch{}\n if(!response.ok || !data.success) throw new Error(data.message || (\"HTTP \"+response.status));\n return data;\n}\nasync function loadOrders(){\n try{\n  setMessage(\"Memuatkan pesanan daripada Worker TEST…\");\n  const data=await api(\"/tng/admin/orders\");\n  orders=Array.isArray(data.orders)?data.orders:[];\n  render();\n  setMessage(\"Berjaya dimuatkan: \"+orders.length+\" pesanan. Mod TEST sahaja.\");\n }catch(error){\n  setMessage(error.message || \"Gagal memuatkan pesanan.\",true);\n  if(String(error.message).includes(\"Unauthorized\")) disconnect();\n }\n}\nfunction showDetails(reference){\n const o=orders.find(item=>item.reference===reference);\n if(!o)return;\n const fields=[[\"Reference\",o.reference],[\"UID\",o.uid],[\"Email\",o.email],[\"Pakej\",o.packageName||o.packageId],[\"Jumlah\",money(o.amount)],[\"Kaedah bayaran\",o.paymentMethod],[\"Status bayaran\",statusLabel(o.paymentStatus)],[\"Status top-up\",o.topupStatus],[\"Dicipta\",o.createdAt],[\"Diluluskan pada\",o.approvedAt],[\"Ditolak pada\",o.rejectedAt],[\"Resit dimuat naik pada\",o.receiptUploadedAt]];\n el(\"detailPanel\").innerHTML=\"<b>Butiran pesanan</b><div class='detailgrid'>\"+fields.map(([label,value])=>\"<div class='detailitem'><b>\"+escapeHtml(label)+\":</b> \"+escapeHtml(value||\"—\")+\"</div>\").join(\"\")+\"</div><p class='muted'>Semakan pembayaran sebenar mesti dibuat dalam TNG Merchant. Dashboard ujian ini tidak mengesahkan transaksi dan tidak menjalankan top-up.</p>\";\n el(\"detailPanel\").classList.remove(\"hidden\");\n el(\"receiptPanel\").classList.add(\"hidden\");\n if(o.receiptKey){\n  const button=document.createElement(\"button\");\n  button.className=\"smallbtn\";\n  button.textContent=\"Lihat resit pelanggan\";\n  button.addEventListener(\"click\",()=>showReceipt(reference));\n  el(\"detailPanel\").appendChild(button);\n }else{\n  const note=document.createElement(\"p\");\n  note.className=\"muted\";\n  note.textContent=\"Resit belum dimuat naik. Kelulusan ujian tidak dibenarkan tanpa resit.\";\n  el(\"detailPanel\").appendChild(note);\n }\n el(\"detailPanel\").scrollIntoView({behavior:\"smooth\",block:\"nearest\"});\n}\n\nasync function showReceipt(reference){\n el(\"receiptPanel\").classList.remove(\"hidden\");\n el(\"receiptStatus\").textContent=\"Memuatkan resit secara private…\";\n el(\"receiptImage\").removeAttribute(\"src\");\n try{\n  const response=await fetch(API+\"/tng/admin/receipt?reference=\"+encodeURIComponent(reference),{headers:{Authorization:\"Bearer \"+adminSecret},cache:\"no-store\"});\n  if(!response.ok){let data={};try{data=await response.json()}catch{}throw new Error(data.message||(\"HTTP \"+response.status))}\n  const blob=await response.blob();\n  if(![\"image/jpeg\",\"image/png\",\"image/webp\"].includes(blob.type))throw new Error(\"Jenis fail resit tidak dibenarkan.\");\n  if(window.receiptObjectUrl)URL.revokeObjectURL(window.receiptObjectUrl);\n  window.receiptObjectUrl=URL.createObjectURL(blob);\n  el(\"receiptImage\").src=window.receiptObjectUrl;\n  el(\"receiptStatus\").textContent=\"Resit dipaparkan secara private untuk semakan admin. Sahkan transaksi dalam TNG Merchant sebelum merekodkan kelulusan.\";\n }catch(error){el(\"receiptStatus\").textContent=error.message||\"Gagal memuatkan resit.\"}\n}\n\\nfunction render(){\n const query=el(\"search\").value.trim().toLowerCase();\n const filter=el(\"filter\").value;\n const filtered=orders.filter(o=>{\n  const status=o.paymentStatus||\"\";\n  const matchesStatus=filter===\"ALL\"||status===filter;\n  const matchesQuery=String(o.reference||\"\").toLowerCase().includes(query)||String(o.uid||\"\").toLowerCase().includes(query);\n  return matchesStatus&&matchesQuery;\n });\n el(\"rows\").innerHTML=filtered.map(o=>{\n  const status=o.paymentStatus||\"\";\n  const cls=status===\"WAITING_PAYMENT\"?\"pending\":status===\"REJECTED\"?\"rejected\":\"approved\";\n  const canAct=status===\"WAITING_PAYMENT\";\n  return \"<tr>\"+\n   \"<td>\"+escapeHtml(o.reference)+\"<br><span class='muted'>\"+escapeHtml(o.createdAt||\"\")+\"</span></td>\"+\n   \"<td>\"+escapeHtml(o.uid)+\"<br><span class='muted'>\"+escapeHtml(o.packageName||o.packageId||\"\")+\"</span></td>\"+\n   \"<td>\"+money(o.amount)+\"</td>\"+\n   \"<td>\"+escapeHtml(o.email||\"—\")+\"</td>\"+\n   \"<td><span class='tag \"+cls+\"'>\"+escapeHtml(statusLabel(status))+\"</span><br><span class='muted'>Top-up: \"+escapeHtml(o.topupStatus||\"—\")+\"</span></td>\"+\n   \"<td><div class='actions'><button class='smallbtn' data-action='details' data-ref='\"+escapeHtml(o.reference)+\"'>Butiran</button><button class='smallbtn' data-action='approve' data-ref='\"+escapeHtml(o.reference)+\"' \"+(!canAct?\"disabled\":\"\")+\">Lulus ujian</button>\"+\n   \"<button class='smallbtn reject' data-action='reject' data-ref='\"+escapeHtml(o.reference)+\"' \"+(!canAct?\"disabled\":\"\")+\">Tolak</button></div></td></tr>\";\n }).join(\"\")||\"<tr><td colspan='6'>Tiada pesanan dijumpai.</td></tr>\";\n el(\"total\").textContent=orders.length;\n el(\"pending\").textContent=orders.filter(o=>o.paymentStatus===\"WAITING_PAYMENT\").length;\n el(\"approved\").textContent=orders.filter(o=>o.paymentStatus===\"APPROVED_PENDING_TOPUP\").length;\n el(\"rejected\").textContent=orders.filter(o=>o.paymentStatus===\"REJECTED\").length;\n}\nfunction disconnect(){\n adminSecret=\"\";\n el(\"secret\").value=\"\";\n el(\"dashboard\").classList.add(\"hidden\");\n el(\"logout\").disabled=true;\n setMessage(\"Log keluar. Secret telah dibuang daripada memori tab.\");\n}\nasync function act(reference,action){\n const verb=action===\"approve\"?\"meluluskan\":\"menolak\";\n if(!confirm(\"Teruskan \"+verb+\" pesanan \"+reference+\" dalam MOD UJIAN? Top-up tidak akan dijalankan.\"))return;\n try{\n  const data=await api(\"/tng/admin/\"+action,{\n   method:\"POST\",\n   headers:{\"Content-Type\":\"application/json\"},\n   body:JSON.stringify({reference})\n  });\n  setMessage(data.message||\"Status berjaya dikemas kini.\");\n  await loadOrders();\n }catch(error){setMessage(error.message||\"Tindakan gagal.\",true)}\n}\nel(\"connect\").addEventListener(\"click\",async()=>{\n adminSecret=el(\"secret\").value.trim();\n if(!adminSecret){setMessage(\"Masukkan TNG_ADMIN_SECRET dahulu.\",true);return}\n try{\n  const health=await fetch(API+\"/health\",{cache:\"no-store\"}).then(r=>r.json());\n  if(!health.success)throw new Error(\"Worker TEST tidak tersedia.\");\n  el(\"dashboard\").classList.remove(\"hidden\");\n  el(\"logout\").disabled=false;\n  await loadOrders();\n }catch(error){setMessage(error.message||\"Sambungan gagal.\",true);adminSecret=\"\"}\n});\nel(\"logout\").addEventListener(\"click\",disconnect);\nel(\"refresh\").addEventListener(\"click\",loadOrders);\nel(\"search\").addEventListener(\"input\",render);\nel(\"filter\").addEventListener(\"change\",render);\nel(\"rows\").addEventListener(\"click\",event=>{\n const button=event.target.closest(\"button[data-action]\");\n if(button&&!button.disabled){if(button.dataset.action===\"details\")showDetails(button.dataset.ref);else act(button.dataset.ref,button.dataset.action);}\n});\n</script></body></html>\n";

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

    if (origin && origin !== ALLOWED_ORIGIN && origin !== new URL(request.url).origin) {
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
      if (url.pathname === "/checkout" && request.method === "GET") {\n        return new Response(CHECKOUT_HTML, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });\n      }\n\n      if (url.pathname === "/admin" && request.method === "GET") {
        return new Response(ADMIN_HTML, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
      }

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

        if (!/^\d{8,12}$/.test(uid)) {
          return json({ success: false, message: "UID tidak sah" }, 400, origin);
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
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


      if (url.pathname === "/tng/upload-receipt" && request.method === "POST") {
        if (!env.RECEIPTS_BUCKET) {
          return json({ success: false, message: "R2 belum dikonfigurasi" }, 503, origin);
        }
        const form = await request.formData();
        const reference = String(form.get("reference") || "").trim();
        const file = form.get("receipt");
        if (!/^ZTN-[a-f0-9-]{36}$/i.test(reference)) {
          return json({ success: false, message: "Reference tidak sah" }, 400, origin);
        }
        if (!(file instanceof File) || !file.size) {
          return json({ success: false, message: "Fail resit diperlukan" }, 400, origin);
        }
        if (file.size > 5 * 1024 * 1024) {
          return json({ success: false, message: "Saiz resit maksimum 5 MB" }, 413, origin);
        }
        const orderKey = "tng:" + reference;
        const saved = await env.ZAHS_ORDERS.get(orderKey);
        if (!saved) return json({ success: false, message: "Pesanan tidak dijumpai" }, 404, origin);
        const order = JSON.parse(saved);
        if (order.paymentStatus !== "WAITING_PAYMENT") {
          return json({ success: false, message: "Pesanan tidak lagi menerima resit" }, 409, origin);
        }
        const bytes = new Uint8Array(await file.arrayBuffer());
        const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
        const isPng = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
        const isWebp = bytes.length >= 12 && String.fromCharCode(...bytes.slice(0,4)) === "RIFF" && String.fromCharCode(...bytes.slice(8,12)) === "WEBP";
        if (!isJpeg && !isPng && !isWebp) {
          return json({ success: false, message: "Format tidak disokong. Gunakan JPG, PNG atau WebP." }, 415, origin);
        }
        const contentType = isJpeg ? "image/jpeg" : isPng ? "image/png" : "image/webp";
        const objectKey = "receipts/" + reference + "/" + crypto.randomUUID();
        await env.RECEIPTS_BUCKET.put(objectKey, bytes, {
          httpMetadata: { contentType, cacheControl: "private, no-store" },
          customMetadata: { reference, uploadedAt: new Date().toISOString() }
        });
        const oldKey = order.receiptKey;
        order.receiptKey = objectKey;
        order.receiptContentType = contentType;
        order.receiptSize = file.size;
        order.receiptUploadedAt = new Date().toISOString();
        await env.ZAHS_ORDERS.put(orderKey, JSON.stringify(order));
        if (oldKey && oldKey !== objectKey) {
          try { await env.RECEIPTS_BUCKET.delete(oldKey); } catch {}
        }
        return json({
          success: true,
          message: "Resit berjaya dimuat naik. Admin masih perlu menyemak transaksi dalam TNG Merchant.",
          receiptUploadedAt: order.receiptUploadedAt
        }, 201, origin);
      }

      if (url.pathname.startsWith("/tng/admin/")) {
        const supplied = request.headers.get("Authorization") || "";
        const expected = env.TNG_ADMIN_SECRET;
        if (!expected || supplied !== "Bearer " + expected) {
          return json({ success: false, message: "Unauthorized" }, 401, origin);
        }


        if (url.pathname === "/tng/admin/receipt" && request.method === "GET") {
          if (!env.RECEIPTS_BUCKET) return json({ success: false, message: "R2 belum dikonfigurasi" }, 503, origin);
          const reference = url.searchParams.get("reference") || "";
          if (!/^ZTN-[a-f0-9-]{36}$/i.test(reference)) return json({ success: false, message: "Reference tidak sah" }, 400, origin);
          const saved = await env.ZAHS_ORDERS.get("tng:" + reference);
          if (!saved) return json({ success: false, message: "Pesanan tidak dijumpai" }, 404, origin);
          const order = JSON.parse(saved);
          if (!order.receiptKey) return json({ success: false, message: "Resit belum dimuat naik" }, 404, origin);
          const object = await env.RECEIPTS_BUCKET.get(order.receiptKey);
          if (!object) return json({ success: false, message: "Fail resit tidak dijumpai" }, 404, origin);
          const contentType = order.receiptContentType || "application/octet-stream";
          return new Response(object.body, {
            headers: {
              "Content-Type": contentType,
              "Content-Length": String(object.size),
              "Content-Disposition": "inline; filename=\"receipt\"",
              "Cache-Control": "private, no-store",
              "X-Content-Type-Options": "nosniff",
              "Access-Control-Allow-Origin": origin,
              "Vary": "Origin"
            }
          });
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

/* Maket İstanbul: otoyollar ve köprü bağlantıları.
   Kullanıcı (7 Ara 2026): "köprüler ve otoyollar devam etsin; arabalar tünele girer gibi kayboluyor, şehre derinlik kat."
   O-1 (15 Temmuz Şehitler Köprüsü), O-2 (Fatih Sultan Mehmet Köprüsü), O-7 (Yavuz Sultan Selim Köprüsü), O-4 ve D-100
   güzergâhları OpenStreetMap'ten (© OpenStreetMap katkıcıları, ODbL 1.0): her yön ayrı taşıt yolu, haritanın kenarına kadar.
   Köprü tablası üstünde araçlar tabla yüksekliğinde gider; köprü başlarında yol rampa/viyadükle iner; tünellerde
   araçlar gerçekten yerin altına girer. Bu yollarla çakışan eski kısa şeritler (köprü şeritleri, cadde parçaları) ayıklanır. */
(function () {
  'use strict';
  const O = {};
  // [x, z, tünel] maket koordinatı; her dizi tek yönlü bir taşıt yolu
  O.HAT = [[[-478.8,-179.9,0],[-443.9,-205.1,0],[-423.2,-223.0,0],[-416.5,-229.0,0],[-410.1,-234.5,0],[-405.2,-238.8,0],[-401.4,-242.1,0],[-388.7,-253.8,0],[-378.8,-266.9,0],[-326.3,-350.9,0],[-311.0,-370.8,0],[-294.0,-386.9,0],[-278.0,-397.8,0],[-250.6,-412.7,0],[-247.3,-414.4,0],[-201.0,-442.4,0],[-195.2,-447.0,0],[-163.4,-477.4,0],[-137.4,-512.6,0],[-119.6,-541.6,0],[-107.9,-554.5,0],[-95.4,-563.1,0],[-82.2,-568.8,0],[-70.4,-571.2,0],[-50.0,-571.9,0],[-43.2,-571.7,0],[10.5,-569.5,0],[21.1,-569.0,0],[33.9,-568.4,0],[36.2,-568.3,0],[70.9,-564.6,0],[76.3,-564.2,0],[87.0,-563.7,0],[137.3,-562.1,0],[172.3,-565.3,0],[193.3,-566.4,0],[209.1,-566.4,0],[226.8,-565.1,0],[240.8,-559.9,0],[253.7,-548.7,0],[261.8,-531.3,0],[271.3,-488.7,0],[278.3,-476.1,0],[287.0,-467.3,0],[288.2,-466.3,0],[292.8,-462.8,0],[313.9,-447.1,0],[348.0,-420.8,0],[374.7,-390.0,0],[470.8,-268.0,0],[486.4,-248.1,0],[498.4,-229.6,0],[500.8,-225.0,0],[505.7,-214.1,0],[514.3,-185.5,0],[518.1,-137.0,0],[518.3,-135.1,0],[522.4,-111.6,0],[530.3,-85.2,0],[536.7,-71.9,0],[556.0,-43.1,0],[557.9,-40.8,0],[570.6,-27.0,0],[613.6,13.8,0],[637.7,37.0,0],[647.3,52.3,0],[651.3,71.4,0],[647.1,94.8,0],[634.7,128.5,0],[628.0,146.2,0],[617.4,173.8,0],[610.5,184.1,0],[602.3,193.1,0],[599.6,195.7,0],[598.5,196.8,0],[596.5,198.2,0]],[[-483.1,-873.9,0],[-465.1,-871.8,0],[-434.3,-862.0,0],[-403.8,-850.7,0],[-379.8,-842.9,0],[-364.7,-840.6,0],[-341.3,-841.7,0],[-319.2,-848.0,0],[-305.8,-854.5,0],[-292.9,-863.6,0],[-282.7,-873.3,0],[-270.9,-887.7,0],[-250.8,-908.2,0],[-235.7,-917.8,0],[-225.5,-922.2,0],[-207.2,-927.1,0],[-174.0,-930.9,0],[-102.5,-930.9,0],[-69.5,-932.4,0],[-60.8,-933.2,0],[-20.5,-937.0,0],[10.6,-941.0,0],[73.5,-953.5,0],[96.6,-954.4,0],[121.1,-952.6,0],[148.7,-946.9,0],[171.2,-939.0,0],[200.6,-926.1,0],[206.4,-923.4,1],[228.0,-913.9,0],[255.0,-901.8,1],[276.7,-892.3,0],[280.5,-890.5,1],[319.1,-873.4,0],[352.8,-859.8,0],[387.3,-848.7,0],[399.3,-845.4,0],[429.7,-838.5,0],[462.1,-833.5,0],[522.3,-829.9,0],[590.3,-833.4,0],[706.2,-840.4,0],[830.2,-846.4,0],[852.7,-842.9,0],[872.3,-835.0,0],[888.3,-824.6,0],[901.5,-812.0,0],[912.3,-796.3,0],[921.9,-773.3,0],[931.9,-741.2,0],[940.8,-719.8,0],[951.9,-699.4,0],[969.7,-675.1,0],[1003.1,-633.1,0],[1089.5,-524.4,0],[1112.7,-490.2,0],[1130.2,-454.7,0],[1143.4,-415.9,0],[1148.9,-389.1,0],[1152.4,-360.3,0],[1151.9,-287.0,0],[1150.8,-238.1,0],[1149.3,-168.9,0],[1149.1,-157.1,0],[1148.4,-51.3,0],[1153.0,1.4,0],[1157.4,59.7,0],[1154.5,103.9,0],[1149.3,131.7,0],[1138.9,163.8,0],[1123.0,197.8,0],[1098.8,235.5,0],[1079.7,264.4,0],[1071.5,276.8,0]],[[-489.5,-1340.7,0],[-471.8,-1342.2,0],[-461.7,-1340.8,0],[-409.9,-1307.1,0],[-402.2,-1304.7,0],[-388.9,-1304.0,0],[-380.2,-1301.5,0],[-361.6,-1290.1,0],[-359.3,-1288.6,0],[-342.7,-1277.5,0],[-334.0,-1264.0,0],[-317.1,-1163.6,0],[-312.2,-1124.8,0],[-298.2,-1087.9,0],[-288.5,-1048.6,0],[-268.7,-1016.3,0],[-254.5,-989.2,0],[-250.9,-974.5,0],[-250.8,-971.4,0]],[[1072.8,277.9,0],[1110.8,220.2,0],[1112.7,217.5,0],[1133.6,180.2,0],[1147.7,143.2,0],[1156.5,104.3,0],[1159.2,57.0,0],[1150.3,-51.4,0],[1150.6,-110.8,0],[1152.8,-219.9,0],[1154.0,-287.5,0],[1154.8,-348.9,0],[1152.8,-375.2,0],[1145.1,-416.6,0],[1135.4,-447.3,0],[1124.7,-471.9,0],[1101.6,-511.3,0],[1004.6,-634.3,0],[971.4,-676.0,0],[957.9,-693.7,0],[943.7,-718.0,0],[932.6,-744.7,0],[925.3,-770.4,0],[918.1,-789.8,0],[905.3,-810.9,0],[886.9,-828.5,0],[868.9,-839.4,0],[845.4,-847.0,0],[820.8,-848.8,0],[706.1,-842.0,0],[590.2,-835.0,0],[520.8,-832.0,0],[470.0,-834.8,0],[432.2,-840.2,0],[424.5,-841.9,0],[389.2,-850.3,0],[353.1,-861.8,0],[319.3,-875.4,0],[281.1,-892.3,0],[277.4,-894.0,1],[255.8,-903.6,0],[228.8,-915.6,1],[207.3,-925.1,0],[201.5,-927.8,1],[185.0,-935.1,0],[175.6,-939.2,0],[149.4,-948.6,0],[123.8,-954.1,0],[100.1,-956.2,0],[76.5,-955.6,0],[54.0,-952.3,0],[11.1,-943.0,0],[-20.6,-938.9,0],[-61.1,-935.1,0],[-64.0,-934.8,0],[-98.9,-932.5,0],[-163.0,-932.9,0],[-189.7,-931.0,0],[-216.7,-927.0,0],[-233.8,-920.8,0],[-250.3,-911.2,0],[-262.9,-900.1,0],[-284.3,-874.8,0],[-294.9,-864.8,0],[-310.4,-854.4,0],[-326.8,-847.4,0],[-348.2,-842.9,0],[-365.6,-842.8,0],[-382.2,-845.6,0],[-403.0,-852.5,0],[-433.7,-863.9,0],[-462.6,-873.2,0],[-482.9,-875.8,0]],[[-450.4,-2388.1,0],[-412.9,-2380.9,0],[-387.7,-2380.3,0],[-368.9,-2381.8,0],[-298.5,-2396.4,0],[-250.2,-2406.9,0],[-227.4,-2411.1,0],[-205.7,-2412.2,0],[-184.9,-2410.3,0],[-159.9,-2404.2,0],[-140.5,-2395.8,0],[-123.2,-2387.4,0],[-99.2,-2375.4,0],[-67.0,-2359.4,0],[-27.1,-2339.4,0],[62.1,-2296.1,0],[74.3,-2291.7,0],[81.5,-2289.4,0],[107.8,-2281.5,0],[143.8,-2274.0,0],[174.1,-2274.1,0],[206.4,-2280.8,0],[232.7,-2292.1,0],[256.5,-2305.3,0],[286.0,-2320.2,0],[316.7,-2329.4,0],[339.6,-2332.0,0],[386.5,-2331.7,0],[475.7,-2330.5,0],[518.5,-2330.1,0],[540.1,-2331.7,0],[626.6,-2346.1,0],[659.0,-2346.5,0],[690.3,-2342.6,0],[709.8,-2338.0,0],[714.5,-2336.7,1],[733.5,-2330.3,0],[762.9,-2317.4,0],[786.3,-2303.0,0],[810.5,-2284.0,0],[834.7,-2260.4,0],[845.4,-2249.5,0],[892.5,-2199.0,0],[915.8,-2176.5,0],[946.6,-2152.8,0],[987.5,-2127.6,0],[1157.3,-2025.7,0],[1186.9,-2009.0,0],[1213.9,-2001.8,0],[1239.4,-2001.8,0]],[[1223.2,-2010.0,0],[1208.1,-2010.2,0],[1183.6,-2015.9,0],[1158.9,-2028.3,0],[989.2,-2130.2,0],[952.4,-2152.9,0],[925.0,-2174.0,0],[902.1,-2195.0,0],[847.0,-2251.0,0],[836.3,-2261.9,0],[807.7,-2289.7,0],[787.4,-2304.8,0],[764.0,-2319.3,0],[735.0,-2332.3,0],[715.2,-2338.9,0],[710.2,-2340.2,1],[690.8,-2344.8,0],[658.5,-2348.7,0],[626.4,-2348.3,0],[535.4,-2333.4,0],[475.7,-2332.7,0],[386.3,-2333.9,0],[364.4,-2334.2,0],[335.2,-2334.0,0],[314.8,-2331.3,0],[293.8,-2325.6,0],[272.3,-2316.4,0],[245.9,-2301.8,0],[213.8,-2285.8,0],[181.4,-2277.2,0],[149.7,-2275.7,0],[130.8,-2278.2,0],[109.9,-2283.3,0],[82.5,-2291.3,0],[47.4,-2305.0,0],[-27.7,-2342.3,0],[-66.0,-2361.5,0],[-98.2,-2377.4,0],[-122.2,-2389.4,0],[-139.5,-2397.8,0],[-159.1,-2406.2,0],[-177.1,-2411.1,0],[-202.7,-2414.4,0],[-227.9,-2413.3,0],[-250.7,-2409.0,0],[-298.4,-2398.7,0],[-366.0,-2384.4,0],[-388.5,-2382.5,0],[-413.3,-2383.3,0],[-434.6,-2386.5,0],[-453.7,-2391.4,0]],[[980.0,478.8,0],[960.9,434.4,0],[951.0,412.3,0],[929.1,376.7,0],[908.1,352.2,0],[892.2,337.0,0],[890.4,335.4,0],[859.5,312.8,0],[801.7,282.8,0],[778.9,271.5,0],[684.8,224.5,0],[644.6,204.9,0]],[[665.7,217.3,0],[683.0,225.8,0],[781.5,274.7,0],[828.6,298.0,0],[861.1,315.8,0],[889.8,337.0,0],[891.6,338.6,0],[916.2,363.3,0],[932.4,384.1,0],[942.8,400.8,0],[953.5,420.9,0],[962.1,442.6,0]],[[1270.0,207.3,0],[1241.7,208.5,0],[1226.5,210.6,0],[1222.7,211.2,0],[1169.7,220.3,0],[1146.9,222.5,0],[1112.9,219.9,0],[1107.3,218.8,0],[1084.6,211.3,0],[1055.9,194.4,0],[1033.6,175.4,0],[1010.8,151.6,0],[980.5,119.4,0],[960.2,101.0,0],[947.5,91.9,0],[927.6,80.6,0],[907.7,73.0,0],[894.7,70.3,0],[893.6,70.1,0],[869.9,68.9,0],[845.0,72.7,0],[822.1,81.7,0],[783.6,101.5,0],[767.6,107.5,0],[753.4,110.8,0],[736.1,112.5,0],[720.8,112.1,0],[703.7,108.6,0],[691.3,103.3,0]],[[-249.3,-965.7,0],[-249.5,-970.6,0],[-250.0,-980.4,0],[-252.6,-989.0,0],[-268.6,-1019.4,0],[-286.5,-1048.1,0],[-297.2,-1090.2,0],[-310.4,-1124.6,0],[-313.1,-1144.0,0],[-319.7,-1189.1,0],[-330.6,-1258.7,0],[-334.3,-1269.2,0],[-339.0,-1276.3,0],[-358.3,-1290.1,0],[-360.6,-1291.5,0],[-371.9,-1298.6,0],[-384.7,-1305.0,0],[-402.5,-1306.5,0],[-409.3,-1308.6,0],[-459.7,-1342.0,0],[-468.4,-1344.0,0]],[[595.6,202.0,0],[598.3,200.0,0],[599.0,199.5,0],[600.7,198.2,0],[604.7,194.9,0],[609.0,190.7,0],[613.2,185.8,0],[615.3,182.7,0],[625.1,159.2,0],[630.2,146.2,0],[635.1,133.1,0],[649.2,95.4,0],[652.2,84.1,0],[653.3,71.4,0],[651.5,58.3,0],[647.7,48.1,0],[640.9,37.3,0],[631.9,27.6,0],[564.4,-36.3,0],[560.6,-40.8,0],[558.1,-44.0,0],[541.6,-68.2,0],[532.7,-86.7,0],[522.4,-122.1,0],[520.3,-135.4,0],[520.1,-138.0,0],[519.1,-155.7,0],[514.2,-192.8,0],[508.9,-210.3,0],[502.1,-225.4,0],[499.2,-230.9,0],[478.8,-260.3,0],[475.5,-264.2,0],[471.8,-268.8,0],[375.6,-390.7,0],[349.5,-421.2,0],[315.1,-448.0,0],[302.2,-457.4,0],[289.7,-467.1,0],[288.3,-468.1,0],[278.9,-478.0,0],[272.7,-489.5,0],[262.9,-533.5,0],[255.5,-549.0,0],[243.4,-560.7,0],[230.2,-566.7,0],[216.7,-568.2,0],[189.1,-568.2,0],[172.1,-567.1,0],[133.1,-563.8,0],[87.1,-565.5,0],[76.8,-566.7,0],[71.1,-567.4,0],[38.4,-570.2,0],[34.6,-570.4,0],[20.3,-571.1,0],[4.3,-571.8,0],[-43.0,-573.8,0],[-49.9,-574.1,0],[-72.6,-573.4,0],[-86.3,-569.8,0],[-103.1,-560.7,0],[-115.5,-549.9,0],[-151.0,-496.4,0],[-166.7,-476.9,0],[-179.9,-463.4,0],[-196.5,-449.1,0],[-203.5,-443.7,0],[-221.8,-431.2,0],[-249.9,-415.4,0],[-260.0,-410.0,0],[-293.7,-389.6,0],[-316.0,-368.4,0],[-328.1,-352.1,0],[-380.3,-267.9,0],[-391.0,-254.8,0],[-402.9,-243.8,0],[-406.0,-241.0,0],[-412.6,-235.4,0],[-417.7,-231.0,0],[-420.1,-228.9,0],[-445.5,-207.1,0],[-479.0,-182.4,0]],[[613.6,13.8,0],[627.3,28.0,0],[632.9,36.4,0],[642.3,65.7,0],[655.8,85.8,0],[670.7,97.9,0],[690.2,107.3,0],[722.4,113.7,0],[752.8,112.2,0],[776.1,106.0,0],[840.3,75.3,0],[869.7,69.8,0],[893.4,71.2,0],[894.7,71.4,0],[922.9,79.8,0],[943.8,90.8,0],[958.8,102.1,0],[968.7,110.6,0],[979.4,120.4,0],[1009.7,152.7,0],[1035.5,179.1,0],[1055.2,195.5,0],[1074.0,207.7,0],[1091.3,215.5,0],[1106.1,220.2,0],[1112.2,221.4,0],[1137.8,223.9,0],[1173.3,221.3,0],[1222.9,212.6,0],[1226.7,212.0,0],[1251.7,209.4,0],[1268.8,208.9,0]]];
  const GEN = 1.5;     // taşıt yolu genişliği (3 şerit ≈ 11 m, maket 1:10 → 1,1; araç ölçeğine göre biraz geniş)
  const EGIM = 0.09;   // rampa eğimi
  const VIYADUK = 3.0; // modellenmemiş deniz geçişinde tabla yüksekliği (Haliç Köprüsü ≈ 20 m; yükseklik 1,5 kat abartılı)
  let I = null;
  const YOL = [];      // { p: [[x, y, z, tunel]], ... }

  function kopruUst(KUTULAR, x, z) {
    let h = -1;
    for (const k of KUTULAR) if (k.ad === 'kopru' && x > k.x0 - 0.6 && x < k.x1 + 0.6 && z > k.z0 - 0.6 && z < k.z1 + 0.6 && k.ust > h) h = k.ust;
    return h;
  }
  // 17 Ara 2026 (öğretmen: "köprülerden geçen yollar iki yakada da uzanabildiği kadar uzansın hemen kesilmesin"):
  // OSM güzergâhları köprülerden birkaç kilometre sonra bitiyordu; arazi devam ederken yol ortada kesiliyordu.
  // Her uç son doğrultusunda uzatılır: denize, bir simge yapının alanına ya da ufkun sonuna (haritanın dışında gerçek kıyı
  // çizgisiyle çizilen metropol) kadar. Gerçek güzergâh değil, yönü doğru bir devam. Şehir kurulmadan önce hesaplanır:
  // uzatmanın geçtiği yere ev dikilmesin.
  O.hazirla = function (I_) {
    I = I_;
    const K = I.HARITA_KUTU, disarda = (x, z) => !!K && (x < K.x0 || x > K.x1 || z < K.z0 || z > K.z1);
    const ufukY = (x, z) => (K && K.ufuk && window.IST_OSM && IST_OSM.ufukY ? IST_OSM.ufukY(I, x, z) : null);
    const kara = (x, z) => disarda(x, z) ? ufukY(x, z) != null : !I.zemin(x, z).su && !I.bosMu(x, z, 0.8);
    const uc = (son, onceki) => {
      let dx = son[0] - onceki[0], dz = son[1] - onceki[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const o = [];
      for (let d = 6; d <= 1500; d += 6) { const x = son[0] + dx * d, z = son[1] + dz * d; if (!kara(x, z)) break; o.push([x, z, 0, 1]); }
      return o.length >= 3 ? o : [];
    };
    I.EK_YOL = [];
    // uzantı ancak haritanın dışına çıkabiliyorsa çizilir: yol gerçekte şehrin dışına doğru devam eder. Suya ya da binaya
    // dayanan (şehrin içinde biten) uç uzatılmaz; eskiden dümdüz uzayıp mahallelerin ortasından geçiyordu (17 Ara akşamı, Beyoğlu ve Üsküdar)
    const kenar = (q) => !K || disarda(q[0], q[1]) || Math.min(q[0] - K.x0, K.x1 - q[0], q[1] - K.z0, K.z1 - q[1]) < 20;
    const disari = (e) => (e.length && kenar(e[e.length - 1])) ? e : [];
    O.UZUN = O.HAT.map((ham) => {
      const n = ham.length, geri = (k) => ham[Math.max(0, Math.min(n - 1, k))];
      const bas = disari(uc(ham[0], geri(3))).reverse(), son = disari(uc(ham[n - 1], geri(n - 4)));
      for (const e of [bas, son]) if (e.length) {
        I.EK_YOL.push(e.map((q) => [q[0], q[1]]));
        for (const q of e) if (!disarda(q[0], q[1])) I.bosBirak(q[0], q[1], 1.8);   // ev, ağaç dikilmesin
      }
      return bas.concat(ham, son);
    });
    O.uzatma = I.EK_YOL.reduce((t, e) => t + e.length * 6, 0);
  };
  O.kur = function (I_, sahne, KUTULAR) {
    I = I_;
    const kopruKut = KUTULAR.filter((k) => k.ad === 'kopru');
    const kopruSerit = (I.YOLLAR || []).filter((y) => y.kopru && !y.otoyol && !y.halic && y.pts.length > 3);   // Haliç'in şehir köprüleri otoyola bağlanmaz
    const K = I.HARITA_KUTU, disarda = (x, z) => !!K && (x < K.x0 || x > K.x1 || z < K.z0 || z > K.z1);
    const ufukY = (x, z) => (K && K.ufuk && window.IST_OSM && IST_OSM.ufukY ? IST_OSM.ufukY(I, x, z) : null);
    for (const ham of (O.UZUN || O.HAT)) {
      // 3 m'de bir örnek
      const P = [];
      for (let i = 0; i + 1 < ham.length; i++) {
        const a = ham[i], b = ham[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 3));
        for (let k = 0; k < n; k++) P.push({ x: a[0] + (b[0] - a[0]) * k / n, z: a[1] + (b[1] - a[1]) * k / n, t: a[2] && b[2] });
      }
      const s = ham[ham.length - 1]; P.push({ x: s[0], z: s[1], t: s[2] });
      for (const q of P) {
        if (disarda(q.x, q.z)) { const y = ufukY(q.x, q.z); q.zem = y == null ? 0 : y; q.su = y == null; q.dis = true; continue; }
        const g = I.zemin(q.x, q.z); q.zem = g.y; q.su = g.su;
      }
      // deniz geçişleri: modellenen köprünün aynı yöndeki şeridine bağlan (OSM çizgisi tabladan birkaç metre kayabilir)
      for (let i = 1; i < P.length - 1; i++) {
        if (!P[i].su || P[i - 1].su) continue;
        let j = i; while (j < P.length && P[j].su) j++;
        if (j >= P.length) { i = j; continue; }
        if (j - i < 3) {   // 21 Ara 2026 denetimi ("köprü yolu boşlukta bitiyor", Riva): dere ya da dar koy, iki yakanın arasından ayaklı kısa viyadük
          const A = P[i - 1], B = P[j], ust = Math.max(A.zem, B.zem) + 0.07;
          for (let k = i; k < j; k++) { P[k].sabit = ust; P[k].viyaduk = true; }
          i = j; continue;
        }
        const A = P[i - 1], B = P[j], dx = B.x - A.x, dz = B.z - A.z;
        let en = null;
        for (const y of kopruSerit) {
          const S = y.pts[0], E = y.pts[y.pts.length - 1];
          if ((E[0] - S[0]) * dx + (E[2] - S[2]) * dz <= 0) continue;
          const d = Math.hypot(S[0] - A.x, S[2] - A.z) + Math.hypot(E[0] - B.x, E[2] - B.z);
          if (d < 620 && (!en || d < en.d)) en = { y, d };
        }
        if (!en) {
          // Haliç bulgusu (16 Ara 2026): O-1'in Haliç Köprüsü modellenmemişti; yol suda kesiliyor, şehir trafiği de iki ucu
          // suyun içinden dümdüz bağlıyordu (araçlar Haliç'in içinden geçiyordu). Modellenmemiş deniz geçişi artık ayaklı bir
          // viyadüktür: tabla sudan VIYADUK yüksekliğinde, köprü başlarında yol rampayla zemine iner.
          for (let k = i; k < j; k++) { P[k].sabit = VIYADUK; P[k].viyaduk = true; }
          i = j; continue;
        }
        const lp = en.y.pts, S = lp[0], E = lp[lp.length - 1];
        let ia = i - 1, ib = j, ea = 1e9, eb = 1e9;
        for (let k = i - 1; k >= Math.max(0, i - 150); k--) { const d = Math.hypot(P[k].x - S[0], P[k].z - S[2]); if (d < ea) { ea = d; ia = k; } }
        for (let k = j; k < Math.min(P.length, j + 150); k++) { const d = Math.hypot(P[k].x - E[0], P[k].z - E[2]); if (d < eb) { eb = d; ib = k; } }
        const ara = lp.map((p) => ({ x: p[0], z: p[2], t: false, zem: I.zemin(p[0], p[2]).y, su: false, sabit: p[1] }));
        // 23 Ara 2026 (sahip, akıllı tahtada TB3 ile: "havadaki arabaları gördüm"): köprü şeridinin ucu ile OSM yolunun en
        // yakın noktası arasında 40-50 birimlik boşluk kalabiliyordu (15 Temmuz Köprüsü'nün Üsküdar başı). Araçlar bu boşluğu
        // tablasız, havada dümdüz geçiyordu. Boşluk 3 birimde bir noktayla doldurulur; yol köprü başı gibi rampayla çizilir.
        const dolgu = (A, B) => { const d = Math.hypot(B.x - A.x, B.z - A.z), n = Math.floor(d / 3), D = [];
          for (let k = 1; k < n; k++) { const x = A.x + (B.x - A.x) * k / n, z = A.z + (B.z - A.z) * k / n, gz = I.zemin(x, z); D.push({ x, z, t: false, zem: gz.y, su: gz.su, uc: true }); }   // uc: köprünün kutusu içinde kalsa da yüzeyi çizilir
          return D; };
        const onD = dolgu(P[ia], ara[0]), sonD = ib < P.length ? dolgu(ara[ara.length - 1], P[ib]) : [];
        if (onD.length) ara[0].uc = true; if (sonD.length) ara[ara.length - 1].uc = true;   // dolguyla köprü şeridinin birleştiği nokta da çizilir
        P.splice(ia + 1, ib - ia - 1, ...onD, ...ara, ...sonD);
        en.y.bagli = true;
        i = ia + onD.length + ara.length + sonD.length;
      }
      for (const q of P) {
        q.tabla = q.sabit != null ? q.sabit : kopruUst(kopruKut, q.x, q.z);
        q.y = q.tabla > 0 ? q.tabla + (q.sabit != null ? 0 : 0.06) : q.zem + 0.07;
      }
      // köprü başları: tabladan zemine eğimle in (iki yönde de)
      for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); if (P[i].tabla < 0 && !P[i].su) P[i].y = Math.max(P[i].y, P[i - 1].y - EGIM * d); }
      for (let i = P.length - 2; i >= 0; i--) { const d = Math.hypot(P[i].x - P[i + 1].x, P[i].z - P[i + 1].z); if (P[i].tabla < 0 && !P[i].su) P[i].y = Math.max(P[i].y, P[i + 1].y - EGIM * d); }
      // 21 Ara 2026 (öğretmen: YSS'nin yanında "arabalar sanki havadaymış gibi"): köprü başında arazi tabladan yüksekse yol
      // tabladan bir anda tepeye sıçrıyordu (denetim: %92-118 eğim). Köprü başından sonraki 80 birimde yol yokuşu da EGIM ile
      // sınırlı: tepeye yarma açılır, yol yerin altında kalan kısımda tüneldeki gibi görünmez.
      { const N = P.length, uz = new Array(N).fill(1e9);
        for (let i = 0, s = 1e9; i < N; i++) { if (i) s += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); if (P[i].tabla > 0) s = 0; uz[i] = Math.min(uz[i], s); }
        for (let i = N - 1, s = 1e9; i >= 0; i--) { if (i < N - 1) s += Math.hypot(P[i].x - P[i + 1].x, P[i].z - P[i + 1].z); if (P[i].tabla > 0) s = 0; uz[i] = Math.min(uz[i], s); }
        for (let i = 1; i < N; i++) { const d = Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); if (P[i].tabla < 0 && !P[i].su && (uz[i] < 80 || P[i - 1].y < P[i - 1].zem - 0.05)) P[i].y = Math.min(P[i].y, P[i - 1].y + EGIM * d); }
        for (let i = N - 2; i >= 0; i--) { const d = Math.hypot(P[i].x - P[i + 1].x, P[i].z - P[i + 1].z); if (P[i].tabla < 0 && !P[i].su && (uz[i] < 80 || P[i + 1].y < P[i + 1].zem - 0.05)) P[i].y = Math.min(P[i].y, P[i + 1].y + EGIM * d); }
        for (const q of P) if (q.tabla < 0 && !q.su && q.y < q.zem - 0.35) q.yarma = true;
      }
      // 28 Ara 2026 (havadaki arabalar): köprünün çarpışma kutuları çizilen tablanın köşelerinden taşıyor; kutunun içinde ama tablanın
      // dışında kalan noktada yol "köprü var" sanılıp çizilmiyordu (YSS'nin Anadolu başı, 70 m boşluk). Tablanın dikdörtgeni esas alınır.
      { const TB = I.KOPRU_TABLA || [], konum = (q, k) => { const dx = q.x - k.x, dz = q.z - k.z; return [dx * k.ux + dz * k.uz, Math.abs(dz * k.ux - dx * k.uz)]; };
        const bosta = P.map((q) => q.tabla > 0 && !q.viyaduk && TB.some((k) => { const [t, o] = konum(q, k); return t > k.t0 - 12 && t < k.t1 + 12 && o < k.g + 12; }) && !TB.some((k) => { const [t, o] = konum(q, k); return t > k.t0 + 0.5 && t < k.t1 - 0.5 && o < k.g - 0.8; }));
        bosta.forEach((b, i) => { if (b) for (const j of [i - 1, i, i + 1]) if (P[j]) P[j].uc = true; }); }
      // tünel: yerin 3 m altı (araçlar görünmez)
      for (const q of P) if (q.t && q.tabla < 0) q.y = q.zem - 3;
      // denizde tabla yoksa yol kesilir
      const runs = [[]];
      for (const q of P) { if (q.su && q.tabla < 0) { if (runs[runs.length - 1].length) runs.push([]); continue; } runs[runs.length - 1].push(q); }
      for (const r of runs) if (r.length > 6) YOL.push(r);
    }
    // yol yüzeyi: bölge dışında ve yükseltilmiş yerlerde (bölge içinde yollar zemin dokusuna çizili)
    const pos = [], idx = [], kenar = [], kidx = [], ayak = [];
    for (const r of YOL) {
      let bas = -1;
      for (let i = 0; i < r.length; i++) {
        const q = r[i], a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)];
        let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
        // 17 Ara 2026 (öğretmen: "köprülerden geçen yollar iki yakada da uzanabildiği kadar uzansın hemen kesilmesin"): ayrıntılı
        // bölgede otoyol zemin dokusunda yoktu; köprü başından sonra asfalt bitiyor, araçlar çimenin üstünden gidiyordu.
        // Artık asfalt bölge içinde de çizilir: köprü başından haritanın kenarına kadar kesintisiz. Kenarlar yerin altında kalmasın.
        const yuksek = q.y - q.zem > 0.35, ciz = !q.t && !q.yarma && (q.tabla < 0 || q.viyaduk || q.uc);
        if (!ciz) { bas = -1; continue; }
        const nx = -tz, nz = tx, n0 = pos.length / 3;
        const ky = (x, z) => yuksek || q.viyaduk ? q.y - 0.03 : Math.max(q.y - 0.03, I.zemin(x, z).y + 0.05);
        pos.push(q.x - nx * GEN / 2, ky(q.x - nx * GEN / 2, q.z - nz * GEN / 2), q.z - nz * GEN / 2, q.x + nx * GEN / 2, ky(q.x + nx * GEN / 2, q.z + nz * GEN / 2), q.z + nz * GEN / 2);
        kenar.push(q.x - nx * (GEN / 2 + 0.12), q.y + 0.08, q.z - nz * (GEN / 2 + 0.12), q.x - nx * GEN / 2, q.y + 0.08, q.z - nz * GEN / 2,
          q.x + nx * GEN / 2, q.y + 0.08, q.z + nz * GEN / 2, q.x + nx * (GEN / 2 + 0.12), q.y + 0.08, q.z + nz * (GEN / 2 + 0.12));
        if (bas >= 0) { idx.push(n0 - 2, n0 - 1, n0, n0 - 1, n0 + 1, n0); const k0 = n0 * 2; kidx.push(k0 - 4, k0 - 3, k0, k0 - 3, k0 + 1, k0, k0 - 2, k0 - 1, k0 + 2, k0 - 1, k0 + 3, k0 + 2); }
        bas = n0;
        if (yuksek && i % 4 === 0) ayak.push([q.x, q.zem - 0.5, q.y - 0.25, q.z]);
        if (q.viyaduk) KUTULAR.push({ x0: q.x - 1.6, x1: q.x + 1.6, z0: q.z - 1.6, z1: q.z + 1.6, y0: q.y - 0.5, ust: q.y + 0.02, ad: 'kopru' });   // tablaya inilebilir
      }
    }
    const yg = new THREE.BufferGeometry(); yg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); yg.setIndex(idx); yg.computeVertexNormals();
    const ym = new THREE.Mesh(yg, new THREE.MeshLambertMaterial({ color: '#4a4d52', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); ym.receiveShadow = true; sahne.add(ym);
    const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.Float32BufferAttribute(kenar, 3)); kg.setIndex(kidx); kg.computeVertexNormals();
    sahne.add(new THREE.Mesh(kg, new THREE.MeshLambertMaterial({ color: '#b9b5ac', side: THREE.DoubleSide })));
    // şerit çizgileri: kesik beyaz (tek geometri)
    { const cz = [];
      for (const r of YOL) for (let i = 0; i + 1 < r.length; i += 2) { const a = r[i], b = r[i + 1]; if (a.t || b.t || (a.tabla > 0 && !a.viyaduk)) continue; const yuksek = a.y - a.zem > 0.35, ly = yuksek ? a.y + 0.005 : Math.max(a.y + 0.005, I.zemin(a.x, a.z).y + 0.075); cz.push(a.x, ly, a.z, a.x + (b.x - a.x) * 0.5, ly + (b.y - a.y) * 0.5, a.z + (b.z - a.z) * 0.5); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cz, 3)); sahne.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#e8e4da' }))); }
    // viyadük ayakları
    if (ayak.length) {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1, 0.5), new THREE.MeshLambertMaterial({ color: '#a7a299' }), ayak.length); const o = new THREE.Object3D();
      ayak.forEach(([x, y0, y1, z], i) => { o.position.set(x, (y0 + y1) / 2, z); o.scale.set(1, Math.max(0.1, y1 - y0), 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      sahne.add(im);
    }
    // araç şeritleri: her taşıt yolunda iki şerit, aynı yönde
    I.YOLLAR = I.YOLLAR || [];
    const yog = I.KADEME === 'tam' ? 0.4 : 0.15;   // uzun yollar: tablette az araç
    for (const r of YOL) for (const o of [-0.35, 0.35]) {
      const pts = [];
      for (let i = 0; i < r.length; i++) { const q = r[i], a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)]; let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; pts.push([q.x - tz / l * o, q.y, q.z + tx / l * o]); }
      I.YOLLAR.push({ pts, yog, kopru: true, otoyol: true });
    }
    O.yolSayisi = YOL.length;
  };
  // otoyolla çakışan eski şeritleri ayıkla (köprü şeritleri tamamen, cadde parçaları boylu boyunca çakıştığı yerde)
  O.ayikla = function (yollar) {
    if (!YOL.length) return yollar;
    const G = new Map(), C = 10, an = (x, z) => Math.floor(x / C) * 100003 + Math.floor(z / C);
    for (const r of YOL) for (const q of r) { const k = an(q.x, q.z); if (!G.has(k)) G.set(k, []); G.get(k).push(q); }
    const yakin = (x, y, z, R) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of G.get(an(x + a * C, z + b * C)) || []) if (Math.hypot(q.x - x, q.z - z) < R && Math.abs(q.y - y) < 3) return true; return false; };
    const cik = [];
    for (const y of yollar) {
      if (y.otoyol) { cik.push(y); continue; }
      const ic = y.pts.map((q) => yakin(q[0], q[1], q[2], y.kopru ? 4 : 2.2));
      if (y.kopru) { if (!y.bagli && ic.filter(Boolean).length < ic.length * 0.4) cik.push(y); continue; }
      const at = ic.map((v, i) => v && ((ic[i - 1] && ic[i - 2]) || (ic[i - 1] && ic[i + 1]) || (ic[i + 1] && ic[i + 2])));
      let par = [];
      for (let i = 0; i < y.pts.length; i++) { if (at[i]) { if (par.length > 1) cik.push(Object.assign({}, y, { pts: par })); par = []; } else par.push(y.pts[i]); }
      if (par.length > 1) cik.push(par.length === y.pts.length ? y : Object.assign({}, y, { pts: par }));
    }
    return cik;
  };
  window.IST_OTOYOL = O;
})();

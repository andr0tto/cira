// Çıra — Bilgi kütüphanesi
// Kurallar: Her iddia bir kaynağa dayanır. Tekrarlanamamış (replike edilemeyen) bulgular açıkça belirtilir.
// Rozet, iddianın ne kadar SAĞLAM olduğunu gösterir; ne kadar etkileyici olduğunu değil.
// Kaynaklar Aralık 2026 itibarıyla kontrol edildi.

export const LEVELS = {
  guclu: { label: 'Güçlü kanıt', desc: 'Birçok bağımsız çalışma ve meta-analiz aynı yönde.' },
  orta: { label: 'Orta kanıt', desc: 'Birden fazla iyi çalışma var; etki koşullara bağlı ya da sınırlı.' },
  sinirli: { label: 'Sınırlı / karışık', desc: 'Az çalışma, küçük örneklem ya da çelişen sonuçlar.' },
  mit: { label: 'Desteklenmiyor', desc: 'Yaygın inanç; kanıt yok ya da karşı yönde.' },
};

export const CATS = [
  { id: 'temel', name: 'Başlarken' },
  { id: 'ogrenme', name: 'Öğrenme bilimi' },
  { id: 'motivasyon', name: 'Motivasyon ve alışkanlık' },
  { id: 'dehb', name: 'DEHB ile çalışmak' },
  { id: 'duygu', name: 'Zor anlar ve duygular' },
  { id: 'mit', name: 'Yaygın mitler' },
];

export const ARTICLES = [
  // ------------------------------------------------------------------ BAŞLARKEN
  {
    id: 'nasil-okunur', cat: 'temel', level: 'guclu',
    title: 'Bu kütüphane nasıl okunur?',
    short: 'Kanıt seviyeleri, etki büyüklüğü ve "bir araştırmaya göre" cümlesine neden dikkatli yaklaşmak gerektiği.',
    body: [
      'Her yazının başında bir **kanıt rozeti** var. Rozet, iddianın ne kadar sağlam olduğunu gösterir; ne kadar etkileyici olduğunu değil. "Sınırlı" rozetli bir yöntem işe yaramıyor demek değildir; henüz yeterince test edilmemiş demektir.',
      '**Meta-analiz**, aynı soruyu soran çok sayıda çalışmanın sonuçlarını istatistiksel olarak birleştirir. Tek bir çalışmadan çok daha güvenilirdir; ama içine giren çalışmalar zayıfsa sonuç da zayıf olur.',
      '**Etki büyüklüğü** (d veya g) bir farkın ne kadar büyük olduğunu gösterir. Kaba bir rehber olarak 0,2 küçük, 0,5 orta, 0,8 büyük sayılır (Cohen). "İstatistiksel olarak anlamlı" demek "büyük" ya da "senin için önemli" demek değildir.',
      '**Replikasyon krizi:** 2010\'lardan itibaren psikolojideki pek çok ünlü bulgu, büyük ve önceden kayıtlı tekrar çalışmalarında tutmadı. Bu kütüphanede tekrarlanamamış bulguları açıkça belirtiyoruz. Sosyal medyada en çok dolaşanlar genellikle bunlar, çünkü en şaşırtıcı olanlar onlar.',
      'Ortalama bir etki herkeste aynı şekilde çalışır demek değildir. En iyi kanıt senin kendi verin: Çıra\'nın Gidişat ekranı, bir yöntemin **sende** işe yarayıp yaramadığını görmen için var.',
    ],
    caution: ['Bu kütüphane tıbbi ya da psikolojik tedavinin yerine geçmez. İlaç, tanı ve ruh sağlığı konularında uzmanına danış.'],
    refs: [
      'Cohen, J. (1988). Statistical Power Analysis for the Behavioral Sciences (2. baskı). Erlbaum.',
      'Open Science Collaboration (2015). Estimating the reproducibility of psychological science. Science, 349(6251).',
    ],
  },

  // ------------------------------------------------------------------ ÖĞRENME
  {
    id: 'geri-getirme', cat: 'ogrenme', level: 'guclu',
    title: 'Kendini test etmek: en güçlü araçlardan biri',
    short: 'Bilgiyi tekrar okumak yerine hafızadan çağırmaya çalışmak, kalıcı öğrenmeyi belirgin biçimde artırır.',
    body: [
      'Roediger ve Karpicke\'nin (2006) klasik deneyinde öğrenciler kısa metinleri ya tekrar tekrar okudu ya da bir kez okuyup hatırladıklarını yazmaya çalıştı. 5 dakika sonraki testte tekrar okuyanlar biraz öndeydi. **Bir hafta sonra tablo tersine döndü:** hatırlamaya çalışan grup metnin yaklaşık %61\'ini, yalnızca okuyan grup %40\'ını hatırladı.',
      'Daha da öğretici olan şu: Tekrar okuyanlar ne kadar hatırlayacaklarına **daha çok güveniyordu**. Okumak tanıdıklık yaratır, tanıdıklık da "öğrendim" gibi hissettirir. Hatırlamaya çalışmak ise zor ve yavaş gelir; ama kalıcılığı asıl o sağlar.',
      'Çok sayıda çalışmayı birleştiren meta-analizler (ör. Adesope ve ark., 2017) pratik testin yeniden çalışmaya ve diğer karşılaştırma koşullarına üstün olduğunu buluyor. Dunlosky ve arkadaşlarının (2013) kapsamlı incelemesinde "yüksek fayda" notu alan yalnızca iki teknik var: bu ve aralıklı tekrar.',
      'Soru çözmek de bir geri getirme biçimidir; **ama yalnızca cevaba bakmadan önce gerçekten denediğinde.** Çözümü okuyup "evet, mantıklı" demek yine tanıdıklık üretir.',
    ],
    doIt: [
      'Bir konuyu çalıştıktan sonra kitabı kapat. Hatırladığın her şeyi boş bir kâğıda yaz ya da yüksek sesle anlat. Sonra kontrol et, eksikleri işaretle.',
      'Soru çözerken cevap anahtarına bakmadan önce en az bir gerçek deneme yap. Yanlışları Hata Defteri\'ne ekle.',
      'Çıra\'da bir konunun tekrar günü geldiğinde önce hatırlamaya çalış, sonra kendine dürüst bir puan ver.',
    ],
    caution: [
      'Zor ve "verimsiz" hissettirir. Bu, yöntemin çalışmadığını değil, zorluğun öğrenmenin parçası olduğunu gösterir (bkz. İstenen zorluklar).',
      'Hiç anlamadığın bir konuda önce anlamaya ihtiyacın var. Test, anlaşılmış bilgiyi kalıcı kılmakta en güçlü.',
      'Karpicke ve Blunt\'un (2011) "test, kavram haritası çıkarmaktan iyidir" bulgusu tekrarlandı; ancak sonraki bir çalışma (Mayrhofer ve ark., 2023) bu karşılaştırmadaki bir çalışma süresi farkına dikkat çekti. "Test, tekrar okumaktan iyidir" sonucu ise çok sayıda çalışmada sağlam.',
    ],
    refs: [
      'Roediger, H. L. & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. Psychological Science, 17(3), 249–255.',
      'Adesope, O. O., Trevisan, D. A. & Sundararajan, N. (2017). Rethinking the use of tests: A meta-analysis of practice testing. Review of Educational Research, 87(3), 659–701.',
      'Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J. & Willingham, D. T. (2013). Improving students\' learning with effective learning techniques. Psychological Science in the Public Interest, 14(1), 4–58.',
      'Karpicke, J. D. & Blunt, J. R. (2011). Retrieval practice produces more learning than elaborative studying with concept mapping. Science, 331(6018).',
      'Mayrhofer, R., Kuhbandner, C. & Frischholz, K. (2023). Re-examining the testing effect as a learning strategy. Frontiers in Psychology, 14.',
    ],
    links: [['Tekrar listesine git', '#/tekrar']],
  },
  {
    id: 'aralikli', cat: 'ogrenme', level: 'guclu',
    title: 'Aralıklı tekrar: aynı süre, daha kalıcı',
    short: 'Aynı toplam süreyi günlere yaymak, tek seferde yığmaktan çok daha kalıcı öğrenme sağlar.',
    body: [
      'Aynı toplam süreyi tek seferde yığmak yerine günlere yaymak, uzun vadeli hatırlamayı güvenilir biçimde artırır. Cepeda ve arkadaşlarının (2006) yüzlerce deneyi birleştiren meta-analizi, bu "aralık etkisini" öğrenme psikolojisinin en sağlam bulgularından biri olarak ortaya koyuyor.',
      'İdeal aralık, bilgiyi ne kadar süre hatırlaman gerektiğine bağlı. Cepeda ve ark. (2008), 1.300\'den fazla kişiyle yaptıkları çalışmada hatırlama süresi uzadıkça en iyi aralığın da uzadığını buldu. Kısa vadelerde aralığın, hedeflenen sürenin kabaca %10–20\'si kadar olması iyi sonuç verdi; çok uzun vadelerde bu oran daha da küçülüyor.',
      'Kesin mekanizma tartışmalı. Önde gelen açıklamalardan biri: biraz unutmaya başladığın bilgiyi yeniden çağırmak, hafızayı daha çok güçlendirir.',
    ],
    doIt: [
      'Çıra, bir konu "çalışılıyor" ya da "tekrarda" olduğunda onu 1, 2, 4, 7, 15, 30… gün sonra tekrar listene getirir. Puanına göre aralık uzar ya da kısalır.',
      'Tekrar = yeniden okumak değil. Önce hatırlamayı dene, sonra kontrol et.',
      'Sınava kadar her konuya birden fazla kez dönebilecek şekilde plan yap; son haftaya yığma.',
    ],
    caution: ['Aralıkların "genişleyerek" artmasının eşit aralıklardan daha iyi olduğu kesin değil; araştırmalar karışık (ör. Karpicke ve Roediger, 2007). Çıra\'nın aralıkları makul bir varsayım, sihirli sayılar değil. Asıl önemli olan aralık bırakmak ve hatırlamaya çalışmak.'],
    refs: [
      'Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T. & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. Psychological Bulletin, 132(3), 354–380.',
      'Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T. & Pashler, H. (2008). Spacing effects in learning: A temporal ridgeline of optimal retention. Psychological Science, 19(11), 1095–1102.',
      'Karpicke, J. D. & Roediger, H. L. (2007). Expanding retrieval practice promotes short-term retention, but equally spaced retrieval enhances long-term retention. JEP: Learning, Memory, and Cognition, 33(4).',
    ],
    links: [['Tekrar listesine git', '#/tekrar']],
  },
  {
    id: 'karisik', cat: 'ogrenme', level: 'orta',
    title: 'Karışık çalışma: sınav gibi çalış',
    short: 'Soru tiplerini karıştırmak pratikte yavaş hissettirir ama "hangi yöntem?" becerisini çalıştırır.',
    body: [
      'Bloklu çalışma: önce 20 türev sorusu, sonra 20 integral. Karışık çalışma: türev, integral ve limit soruları karışık sırada. Karışık çalışma pratik sırasında daha kötü sonuç verir ve yavaş hissettirir; ama sonradan daha iyi hatırlatır.',
      'Rohrer ve Taylor (2007) üniversite öğrencilerine farklı cisimlerin hacmini hesaplamayı öğretti. Pratik sırasında bloklu çalışanlar daha başarılıydı; **bir hafta sonraki testte ise karışık çalışanlar açık ara öndeydi** (aktarılan değerlerle yaklaşık %63\'e %20). 54 sınıfta yapılan randomize bir çalışma da (Rohrer ve ark., 2020) bir ay sonraki testte karışık grubun daha yüksek puan aldığını buldu (%61\'e %38).',
      'Neden? Sınavda sorular karışık gelir. Bloklu çalışmada hangi yöntemi kullanacağını zaten bilirsin. Karışık çalışma ise asıl zor beceriyi, yani **"bu soru hangi yöntemi istiyor?"** sorusunu çalıştırır.',
      'Brunmair ve Richter\'in (2019) meta-analizi ortalama orta düzeyde bir fayda buldu (g = 0,42) ama etkinin malzemeye göre çok değiştiğini gösterdi: birbirine karıştırılabilen kategorilerde güçlü; kelime listelerinde ve düz metinlerde faydasız, hatta zararlı olabiliyor.',
    ],
    doIt: [
      'Yeni bir konuyu ilk öğrenirken bloklu başlamak normal. Pekiştirme aşamasında soru setlerine eski konuları karıştır.',
      'Konu testlerinden sonra karma testlere ve denemelere geç.',
    ],
    caution: ['Karışık çalışma özellikle matematik, fen ve birbirine benzeyen kategorileri ayırt etmede işe yarıyor. Kelime ezberi ya da bir metni anlamak için bu yöntemi zorlamana gerek yok.'],
    refs: [
      'Rohrer, D. & Taylor, K. (2007). The shuffling of mathematics problems improves learning. Instructional Science, 35, 481–498.',
      'Rohrer, D., Dedrick, R. F., Hartwig, M. K. & Cheung, C.-N. (2020). A randomized controlled trial of interleaved mathematics practice. Journal of Educational Psychology, 112(1), 40–52.',
      'Brunmair, M. & Richter, T. (2019). Similarity matters: A meta-analysis of interleaved learning and its moderators. Psychological Bulletin, 145(11), 1029–1052.',
    ],
  },
  {
    id: 'okumak-yetmez', cat: 'ogrenme', level: 'guclu',
    title: 'Tekrar okumak ve altını çizmek neden yanıltır?',
    short: 'En yaygın çalışma yöntemleri en az etkili olanlar. Sebebi: tanıdıklık, öğrenme gibi hissettirir.',
    body: [
      'Dunlosky ve arkadaşları (2013) on yaygın öğrenme tekniğini mevcut araştırmalar ışığında değerlendirdi. Tekrar okuma, altını çizme ve özet çıkarma "düşük fayda" grubunda yer aldı; üstelik bunlar öğrencilerin en sık kullandığı yöntemler.',
      'Sorun **akıcılık yanılsaması**: Bir metni ikinci kez okurken her şey tanıdık gelir, okuma kolaylaşır. Beyin bu kolaylığı "biliyorum" diye yorumlar. Ama sınavda senden tanıman değil **hatırlaman** istenir ve bunlar farklı beceriler (Bjork, Dunlosky ve Kornell, 2013).',
      'Bu yöntemler tamamen işe yaramaz değil: İlk okuma anlamak için gerekli, iyi bir özet de düşünmeyi gerektirir. Sorun, onları ana yöntem yapmak.',
    ],
    doIt: [
      'Okurken her bölüm sonunda kitabı kapat ve 3 cümleyle ne anlattığını söyle.',
      'Altını çizeceksen az çiz; sonra çizdiğin yerleri soruya çevir ve kendine sor.',
      '"Bu konuyu biliyorum" hissine güvenme; boş kâğıt testiyle doğrula.',
    ],
    refs: [
      'Dunlosky, J. ve ark. (2013). Improving students\' learning with effective learning techniques. Psychological Science in the Public Interest, 14(1).',
      'Bjork, R. A., Dunlosky, J. & Kornell, N. (2013). Self-regulated learning: Beliefs, techniques, and illusions. Annual Review of Psychology, 64, 417–444.',
    ],
  },
  {
    id: 'aciklama', cat: 'ogrenme', level: 'orta',
    title: 'Kendine açıklamak ve "Neden?" diye sormak',
    short: 'Bir çözümün her adımını kendine neden yaptığını anlatmak, orta düzeyde ama güvenilir bir fayda sağlar.',
    body: [
      'Dunlosky ve ark. (2013) iki tekniğe "orta fayda" notu verdi: **ayrıntılı sorgulama** (bir bilginin neden doğru olduğunu kendine sormak) ve **kendine açıklama** (bir çözümün her adımını neden yaptığını kendine anlatmak). Kendine açıklamanın faydası, çözümlü örneklerle çalışan öğrencilerde ilk kez Chi ve arkadaşları (1989) tarafından ayrıntılı biçimde gösterildi.',
      'Etki, yeni bilgiyi zaten bildiklerine bağlayabildiğin ölçüde artıyor. Konu hakkında hiç ön bilgin yoksa "neden" sorusuna yanlış cevaplar üretme riski var.',
      'Popüler "Feynman tekniği" (bir konuyu bir çocuğa anlatır gibi anlatmak) bu adla bilimsel olarak test edilmiş bir yöntem değil; ama dayandığı iki ilke, yani kendine açıklama ve hatırlamaya çalışma, araştırmayla destekleniyor.',
    ],
    doIt: [
      'Çözümlü bir örneği okurken her adımda dur: "Bu adımı neden attı?" Cevabı kendi cümlelerinle söyle.',
      'Bir formülü ezberlemeden önce nereden geldiğini kendine açıklamaya çalış.',
      'Açıklayamadığın yer, tam olarak çalışman gereken yer. Onu Çıra\'da konunun notuna yaz.',
    ],
    refs: [
      'Dunlosky, J. ve ark. (2013). Psychological Science in the Public Interest, 14(1).',
      'Chi, M. T. H., Bassok, M., Lewis, M. W., Reimann, P. & Glaser, R. (1989). Self-explanations: How students study and use examples in learning to solve problems. Cognitive Science, 13(2), 145–182.',
    ],
  },
  {
    id: 'istenen-zorluk', cat: 'ogrenme', level: 'orta',
    title: 'İstenen zorluklar: zor hissettiren her şey kötü değil',
    short: 'Çalışırken ne kadar iyi gittiği, sonradan ne kadar hatırlayacağını güvenilir biçimde göstermez.',
    body: [
      'Robert Bjork\'un "istenen zorluklar" kavramına göre öğrenirken işi biraz zorlaştıran bazı koşullar (hatırlamaya çalışmak, aralık bırakmak, konuları karıştırmak) anlık performansı düşürür ama kalıcı öğrenmeyi artırır.',
      'Kritik ayrım **performans** ile **öğrenme** arasında. Çalışırken ne kadar iyi gittiği (performans), sonradan ne kadar hatırladığını (öğrenme) güvenilir biçimde göstermez; çoğu zaman ikisi ters yönde hareket eder.',
      'Sorun şu ki insanlar bunu sezgisel olarak tersine değerlendiriyor. Kornell ve Bjork\'un (2008) çalışmasında katılımcıların çoğu, aralıklı çalışmayla daha iyi sonuç almalarına rağmen yığılmış çalışmanın daha etkili olduğuna inandı.',
    ],
    doIt: [
      'Çalışırken gelen "zorlanıyorum" hissini başarısızlık işareti olarak değil, beynin çalıştığı yerin işareti olarak oku.',
      'Bir yöntemin işe yarayıp yaramadığını o günkü hisle değil, birkaç gün sonraki hatırlamayla değerlendir.',
    ],
    caution: ['Her zorluk "istenen" değil. Anlamadığın bir şeyi zorla ezberlemek, uykusuz çalışmak ya da dikkat dağıtıcı bir ortam öğrenmeyi zorlaştırır ama iyileştirmez.'],
    refs: [
      'Bjork, R. A. (1994). Memory and metamemory considerations in the training of human beings. Metcalfe & Shimamura (Ed.), Metacognition. MIT Press.',
      'Bjork, E. L. & Bjork, R. A. (2011). Making things hard on yourself, but in a good way: Creating desirable difficulties to enhance learning. Psychology and the Real World. Worth.',
      'Kornell, N. & Bjork, R. A. (2008). Learning concepts and categories: Is spacing the "enemy of induction"? Psychological Science, 19(6), 585–592.',
    ],
  },
  {
    id: 'hata', cat: 'ogrenme', level: 'orta',
    title: 'Hatalardan öğrenmek: Hata Defteri neden işe yarar?',
    short: 'Hata + düzeltici geri bildirim öğrenmeyi destekler. Emin olduğun yanlışlar daha kolay düzelir.',
    body: [
      'Yanlış cevap verip ardından **doğru cevabı görmek** öğrenmeyi destekler. Metcalfe\'nin (2017) derlemesi, düzeltici geri bildirim olduğu sürece hata yapmanın öğrenmeye zarar vermediğini, çoğu zaman yardım ettiğini gösteriyor.',
      'İlginç bir bulgu **aşırı düzeltme etkisi**: Butterfield ve Metcalfe (2001), insanların çok emin oldukları yanlışları, doğru cevap gösterildiğinde daha kolay düzelttiğini buldu. Kısmen "emin olduğum şey yanlışmış" şaşkınlığının dikkati artırmasıyla açıklanıyor. Çıra\'daki hata kaydında "ne kadar emindin?" sorusu bu yüzden var.',
      'Hataları nedenine göre ayırmak (bilgi eksiği mi, dikkat mi, süre mi, soruyu yanlış okumak mı?) pratik bir araç, çünkü her biri farklı bir çözüm ister. Bu sınıflandırmanın kendisi doğrudan araştırılmış bir yöntem değil; sağduyuya dayalı bir düzen.',
    ],
    doIt: [
      'Yanlış yaptığın her soruyu Hata Defteri\'ne kısa bir notla ekle: ne oldu, neden oldu, bir dahakine ne yapacaksın.',
      'Hata kayıtları da aralıklı tekrara girer. Birkaç gün sonra aynı soruyu çözüme bakmadan yeniden çöz.',
      'Dikkat hataların çoksa çözüm hızını değil kontrol alışkanlığını çalış.',
    ],
    refs: [
      'Metcalfe, J. (2017). Learning from errors. Annual Review of Psychology, 68, 465–489.',
      'Butterfield, B. & Metcalfe, J. (2001). Errors committed with high confidence are hypercorrected. JEP: Learning, Memory, and Cognition, 27(6), 1491–1494.',
    ],
    links: [['Hata ve tekrar listesi', '#/tekrar']],
  },
  {
    id: 'uyku', cat: 'ogrenme', level: 'guclu',
    title: 'Uyku: öğrenmenin görünmeyen yarısı',
    short: 'Uyku yeni bilgiyi pekiştirir; uykusuzluk hem dikkati hem öğrenmeyi bozar.',
    body: [
      'Uykunun, gün içinde öğrenilen bilgilerin pekişmesine (konsolidasyon) katkıda bulunduğu, onlarca yıllık araştırmayla desteklenen bir bulgu (Diekelmann ve Born, 2010).',
      'Uykusuzluk iki yönden zarar verir. Dikkati ve çalışma belleğini bozar (Lim ve Dinges, 2010), yani o günkü çalışmanın kalitesi düşer. Yeni bilgiyi kodlamayı da zorlaştırır. Sınav öncesi sabahlamak, hem öğrendiklerini pekiştirme fırsatını hem de ertesi günkü dikkatini harcamak demek.',
      'DEHB\'de uyku sorunları sık görülür. Metilfenidat gibi uyarıcı ilaçların bilinen yan etkileri arasında uykuya dalma güçlüğü de var. Uyku sorunlarını ilaç saatiyle birlikte doktoruna anlatmak değerli bir bilgi.',
    ],
    doIt: [
      'Çıra\'nın günlük check-in\'inde uyku saatini gir. Birkaç hafta sonra Gidişat ekranı uyku ile odak süren arasındaki ilişkiyi gösterir (nedensellik değil, ilişki).',
      'Zor bir konuyu çalıştığın günün gecesini feda etme; ertesi gün kısa bir tekrar, gece yarısı çalışmasından daha değerli.',
    ],
    caution: ['Uyku üzerine bazı popüler kitaplar, bilim insanlarınca abartılı bulunan kesin rakamlar içeriyor. Burada yalnızca genel kabul gören sonuçlara yer verdik.'],
    refs: [
      'Diekelmann, S. & Born, J. (2010). The memory function of sleep. Nature Reviews Neuroscience, 11(2), 114–126.',
      'Lim, J. & Dinges, D. F. (2010). A meta-analysis of the impact of short-term sleep deprivation on cognitive variables. Psychological Bulletin, 136(3), 375–389.',
    ],
  },
  {
    id: 'hareket', cat: 'ogrenme', level: 'orta',
    title: 'Hareket ve dikkat',
    short: 'Tek seferlik egzersiz sonrası dikkat testlerinde küçük bir iyileşme var. Mucize değil, ucuz bir deneme.',
    body: [
      'Tek seferlik egzersizin bilişsel performansa etkisini inceleyen meta-analizler (ör. Chang ve ark., 2012) egzersizden sonra yürütücü işlev ve dikkat testlerinde **küçük** bir iyileşme buluyor. Etki; egzersizin süresine, yoğunluğuna ve ölçüm zamanına göre değişiyor.',
      'DEHB\'li çocuk ve gençlerde yapılan çalışmalar umut verici sonuçlar bildiriyor ama çalışma sayısı ve kalitesi sınırlı.',
      'Duygusal tarafta bir uyarı: Kjærvik ve Bushman\'ın (2024) meta-analizine göre koşu gibi uyarılmayı artıran etkinlikler öfkeyi ortalamada azaltmıyor. Öfke için nefes gibi sakinleştirici yöntemler daha etkili.',
    ],
    doIt: [
      'Uzun bir çalışma bloğundan önce 10 dakikalık tempolu bir yürüyüş dene; etkisini Çıra\'daki odak puanınla kendin karşılaştır.',
      'Molalarda ekran yerine kısa bir hareket seç.',
    ],
    refs: [
      'Chang, Y. K., Labban, J. D., Gapin, J. I. & Etnier, J. L. (2012). The effects of acute exercise on cognitive performance: A meta-analysis. Brain Research, 1453, 87–101.',
      'Kjærvik, S. L. & Bushman, B. J. (2024). A meta-analytic review of anger management activities that increase or decrease arousal: What fuels or douses rage? Clinical Psychology Review, 109.',
    ],
  },
  {
    id: 'telefon', cat: 'ogrenme', level: 'orta',
    title: 'Telefon, bildirimler ve dikkat',
    short: 'Bildirimin kendisi dikkati böler. "Telefon masada dursa bile zekânı düşürür" iddiası ise tekrarlanamadı.',
    body: [
      '**Sağlam olan:** Dikkat isteyen iki iş arasında gidip gelmek zaman ve doğruluk kaybettirir. Buna görev değiştirme maliyeti denir (Monsell, 2003). "Aynı anda iki iş" aslında hızlı geçişlerden ibaret.',
      '**Bildirimler:** Stothart ve ark. (2015) 166 üniversite öğrencisiyle yaptıkları deneyde, telefona hiç bakmasalar bile bildirim alan öğrencilerin dikkat görevinde daha çok hata yaptığını buldu. Etki, aktif telefon kullanımıyla karşılaştırılabilir büyüklükteydi.',
      '**Tartışmalı olan:** "Telefonun masada durması bile bilişsel kapasiteni düşürür" iddiası (Ward ve ark., 2017) çok yayıldı. Ancak önceden kayıtlı doğrudan tekrar çalışmaları (ör. Ruiz Pardo ve Minda, 2022) bu etkiyi bulamadı. Telefonu başka odaya koymak kötü bir fikir değil; ama asıl kanıt bildirimler ve telefona bakma dürtüsü için.',
    ],
    doIt: [
      'Odak oturumundan önce bildirimleri kapat (telefonun Odak / Rahatsız Etme modu).',
      'Aklına gelen "şuna da bir bakayım" düşüncesini Çıra\'nın Park Alanı\'na yaz; oturum bitince bakarsın.',
      'Telefonu uzağa koymak sende işe yarıyorsa kullan. Kendi deneyimin geçerli bir veri.',
    ],
    refs: [
      'Monsell, S. (2003). Task switching. Trends in Cognitive Sciences, 7(3), 134–140.',
      'Stothart, C., Mitchum, A. & Yehnert, C. (2015). The attentional cost of receiving a cell phone notification. JEP: Human Perception and Performance, 41(4), 893–897.',
      'Ward, A. F., Duke, K., Gneezy, A. & Bos, M. W. (2017). Brain drain: The mere presence of one\'s own smartphone reduces available cognitive capacity. Journal of the Association for Consumer Research, 2(2).',
      'Ruiz Pardo, A. C. & Minda, J. P. (2022). Reexamining the "brain drain" effect: A replication of Ward et al. (2017). Acta Psychologica, 230.',
    ],
  },
  {
    id: 'mola', cat: 'ogrenme', level: 'sinirli',
    title: 'Pomodoro ve molalar: kanıt ne diyor?',
    short: 'Düzenli, önceden belirlenmiş molalar yardımcı olabilir. Tek bir "doğru süre" ise yok.',
    body: [
      '"25 dakika çalış, 5 dakika mola" kuralıyla bilinen Pomodoro tekniği çok popüler, ama bu adla yapılmış kontrollü araştırma az.',
      'Biwer ve ark. (2023) öğrencileri üç gruba ayırdı: istediği zaman mola verenler, 24 dakika çalışıp 6 dakika mola verenler ve 12+3 dakikalık bloklarla çalışanlar. Sistemli mola verenler daha az yorgunluk ve dağınıklık, daha yüksek motivasyon bildirdi ve benzer miktarda işi daha kısa sürede bitirdi. Kendi kendine mola verenler daha uzun oturumlar ve daha uzun molalar yaptı.',
      'Ancak 2025\'te yayımlanan takip çalışmaları farklı ve birbiriyle de çelişen sonuçlar buldu. Kısacası **tek bir doğru süre yok.** Molanın düzenli ve önceden belirlenmiş olması yardımcı olabilir; ideal süre kişiden kişiye değişiyor.',
    ],
    doIt: [
      'Çıra\'da 25+5 ve 50+10 seçeneklerini dene; Gidişat\'ta hangisinde odak puanının daha yüksek olduğuna bak.',
      'Başlamak zorsa kısa bloklarla başla (ör. "Sadece 5 dk").',
      'Molada kendiliğinden biten şeyler seç (su içmek, kısa yürüyüş). Sonsuz akışlı videolar molayı bitirmeyi zorlaştırır.',
    ],
    refs: ['Biwer, F., Wiradhany, W., oude Egbrink, M. G. A. & de Bruin, A. B. H. (2023). Understanding effort regulation: Comparing "Pomodoro" breaks and self-regulated breaks. British Journal of Educational Psychology, 93(S2).'],
  },
  {
    id: 'gurultu', cat: 'ogrenme', level: 'sinirli',
    title: 'Beyaz, pembe, kahverengi gürültü',
    short: 'DEHB\'de küçük bir fayda var gibi görünüyor; DEHB olmayanlarda ise küçük bir zarar. Kahverengi gürültü hiç çalışılmamış.',
    body: [
      'Nigg ve ark. (2024) meta-analizinde, DEHB tanılı ya da DEHB belirtileri yüksek çocuk ve genç yetişkinlerde beyaz/pembe gürültünün laboratuvar dikkat görevlerinde **küçük ama anlamlı bir fayda** sağladığını buldu (g ≈ 0,25). DEHB olmayanlarda ise etki küçük ve **olumsuzdu** (g ≈ −0,21).',
      'Bu bulgu, Söderlund ve arkadaşlarının "orta düzey uyarılma" modeliyle uyumlu: Dışarıdan gelen hafif bir uyaran, uyarılma düzeyi düşük bir beynin performansını iyileştirebilir. Bu hâlâ bir model, kanıtlanmış bir mekanizma değil.',
      'Sınırlar: Çalışmalar az ve kısa, plasebo kontrolü zayıf. **Kahverengi gürültü** sosyal medyada çok popüler olsa da meta-analize girecek bir çalışma bile bulunamadı.',
      'Arka planda sözlü müzik ise okuma ve hatırlama işlerinde ortalamada küçük bir olumsuz etki gösteriyor (Kämpfe ve ark., 2011).',
    ],
    doIt: [
      'Odak ekranında gürültü seçeneklerini dene. Birkaç oturum gürültülü, birkaçını gürültüsüz çalış ve odak puanlarını karşılaştır.',
      'Okuma ve yazma işlerinde sözsüz sesleri tercih et.',
    ],
    caution: ['Ses seviyesini düşük tut; uzun süre yüksek sesle dinlemek işitmeye zarar verebilir.'],
    refs: [
      'Nigg, J. T., Bruton, A., Kozlowski, M. B., Johnstone, J. M. & Karalunas, S. L. (2024). Systematic review and meta-analysis: Do white noise or pink noise help with task performance in youth with ADHD or with elevated attention problems? JAACAP, 63(8), 778–788.',
      'Söderlund, G., Sikström, S. & Smart, A. (2007). Listen to the noise: Noise is beneficial for cognitive performance in ADHD. Journal of Child Psychology and Psychiatry, 48(8), 840–847.',
      'Kämpfe, J., Sedlmeier, P. & Renkewitz, F. (2011). The impact of background music on adult listeners: A meta-analysis. Psychology of Music, 39(4), 424–448.',
    ],
  },

  // ------------------------------------------------------------------ MOTİVASYON
  {
    id: 'eger-ise', cat: 'motivasyon', level: 'guclu',
    title: 'Eğer–o zaman planları',
    short: 'Bir niyeti "Eğer [durum], o zaman [davranış]" biçimine çevirmek hedefe ulaşmayı belirgin biçimde artırır.',
    body: [
      'Bir hedefi ("daha çok çalışacağım") bir durum-davranış eşleşmesine çevirmek: **"Eğer [durum], o zaman [davranış]."** Buna uygulama niyeti (implementation intention) denir.',
      'Gollwitzer ve Sheeran (2006), 94 bağımsız testi birleştiren meta-analizlerinde bu planların hedefe ulaşmada orta-büyük bir etki yarattığını buldu (d = 0,65). Mekanizma: Durum zihinde önceden "işaretlendiği" için o an geldiğinde davranış daha az irade gerektirir ve daha otomatik başlar.',
      'DEHB açısından önemli: Gawrilow ve Gollwitzer (2008), DEHB tanılı çocuklarda eğer-o zaman planlarının tepki ketlemesini (dürtüyü durdurmayı) iyileştirdiğini gösterdi.',
    ],
    doIt: [
      '"Eğer okuldan dönüp çantamı bırakırsam, o zaman masaya oturup Hata Defteri\'nden 5 soru çözeceğim."',
      '"Eğer telefonu elime almak istersem, o zaman aklımdakini Park Alanı\'na yazıp işe döneceğim."',
      '"Eğer canım hiç istemezse, o zaman sadece 5 dakikalık zamanlayıcıyı başlatacağım."',
      'Bu planları Pusula\'daki "Kurallarım" bölümüne ve hedeflerine ekle.',
    ],
    caution: ['Durum ne kadar belirgin olursa (saat, yer, önceki eylem) o kadar iyi çalışır. "Eğer vaktim olursa" gibi belirsiz durumlar zayıf kalır.'],
    refs: [
      'Gollwitzer, P. M. & Sheeran, P. (2006). Implementation intentions and goal achievement: A meta-analysis of effects and processes. Advances in Experimental Social Psychology, 38, 69–119.',
      'Gawrilow, C. & Gollwitzer, P. M. (2008). Implementation intentions facilitate response inhibition in children with ADHD. Cognitive Therapy and Research, 32(2), 261–280.',
    ],
    links: [['Pusula\'ya kural ekle', '#/pusula']],
  },
  {
    id: 'woop', cat: 'motivasyon', level: 'orta',
    title: 'WOOP: hayal et, ama engeli de gör',
    short: 'Yalnızca olumlu hayal kurmak enerjiyi düşürebilir. İstek + engel + plan birlikte daha iyi çalışır.',
    body: [
      'Gabriele Oettingen\'in araştırmaları rahatsız edici bir bulgu ortaya koydu: İstenen bir geleceği yalnızca olumlu biçimde hayal etmek, o hedef için harcanan enerjiyi **azaltabiliyor** (ör. Kappes ve Oettingen, 2011).',
      'Önerilen alternatif **zihinsel karşılaştırma**: İstediğin sonucu hayal et, sonra seni ondan alıkoyacak **iç engeli** açıkça düşün. Buna bir eğer-o zaman planı eklenince WOOP çıkar: Wish (dilek), Outcome (en iyi sonuç), Obstacle (engel), Plan.',
      'Duckworth ve ark. (2011), sınava hazırlanan 66 lise öğrencisine 30 dakikalık bir WOOP yazma çalışması yaptırdı. Bu öğrenciler yaz boyunca kontrol grubundan **%60\'tan fazla daha çok deneme sorusu** çözdü. Örneklem küçük ve ölçülen şey sınav puanı değil çözülen soru sayısı; ama tam da istediğimiz davranış.',
    ],
    doIt: [
      'Çıra\'da hedef eklerken WOOP alanlarını doldur. Engel kısmına dış koşulları değil, kendi içindeki engeli yaz: "yorgun gelince telefona kaçmam" gibi.',
      'Planı eğer-o zaman biçiminde yaz.',
    ],
    refs: [
      'Oettingen, G. (2012). Future thought and behaviour change. European Review of Social Psychology, 23(1), 1–63.',
      'Kappes, H. B. & Oettingen, G. (2011). Positive fantasies about idealized futures sap energy. Journal of Experimental Social Psychology, 47(4), 719–729.',
      'Duckworth, A. L., Grant, H., Loew, B., Oettingen, G. & Gollwitzer, P. M. (2011). Self-regulation strategies improve self-discipline in adolescents: Benefits of mental contrasting and implementation intentions. Educational Psychology, 31(1), 17–26.',
    ],
    links: [['Hedef ekle', '#/plan/hedefler']],
  },
  {
    id: 'aliskanlik', cat: 'motivasyon', level: 'orta',
    title: 'Alışkanlık gerçekte ne kadar sürer?',
    short: '"21 gün" bir efsane. Ortalama 66 gün; kişiye göre 18 ile 254 gün arası. Bir gün kaçırmak süreci bozmuyor.',
    body: [
      'Lally ve ark. (2010), katılımcılardan 12 hafta boyunca her gün yeni bir sağlık davranışı yapmalarını istedi ve davranışın ne kadar "otomatik" hissettirdiğini ölçtü (96 kişi başladı, 82 kişi tamamladı). Otomatikliğin plato yapması ortalama **66 gün** sürdü; kişiye göre **18 ile 254 gün** arasında değişti (üst uç, eğriden yapılan bir tahmin). Karmaşık davranışlar daha uzun sürdü.',
      '**"21 günde alışkanlık" fikrinin bilimsel bir dayanağı yok.** Bu sayı genellikle 1960\'larda yayımlanmış popüler bir kitaba dayandırılıyor; bir deney sonucu değil.',
      'Çalışmanın en önemli bulgularından biri: **Bir günü kaçırmak alışkanlık oluşumunu belirgin biçimde bozmadı.** Alışkanlığı bozan asıl şey, seri kırılınca her şeyi bırakmak.',
    ],
    doIt: [
      'Aynı bağlamı kullan: aynı saat, aynı yer, aynı tetikleyici (ör. akşam yemeğinden hemen sonra).',
      'Çıra bilerek gün serisi saymaz. Haftalık toplam gösterir; bir gün boş geçerse hafta bitmez.',
      'Kötü bir günde "sıfır" yerine "minimum" yap: 5 dakika ya da 5 soru.',
    ],
    refs: ['Lally, P., van Jaarsveld, C. H. M., Potts, H. W. W. & Wardle, J. (2010). How are habits formed: Modelling habit formation in the real world. European Journal of Social Psychology, 40(6), 998–1009.'],
  },
  {
    id: 'erteleme', cat: 'motivasyon', level: 'orta',
    title: 'Erteleme: tembellik değil, duygu meselesi',
    short: 'Erteleme, kötü hissettiren bir görevden kaçıp kısa vadede rahatlamaktır. Çözüm kendine kızmak değil.',
    body: [
      'Steel\'in (2007) erteleme üzerine kapsamlı meta-analizi, ertelemenin en güçlü ilişkili olduğu etkenleri ortaya koydu: görevin **itici** olması, ödülün **zaman olarak uzakta** olması ve **dürtüsellik**.',
      'Sirois ve Pychyl (2013) ertelemeyi bir **kısa vadeli ruh hâli onarımı** olarak tanımlıyor: Görev kötü hissettirdiğinde ondan kaçmak o an için rahatlatır. Bedeli sonra, genellikle faiziyle ödenir.',
      'Pratik sonuç: Ertelemeyle başa çıkmak için kendine kızmak yerine görevin **itici tarafını küçültmek** ve **ödülü yakına getirmek** gerekir.',
      'Kendine kızmakla ilgili bir bulgu: Wohl, Pychyl ve Bennett (2010), ilk sınava hazırlanırken ertelediği için kendini affeden öğrencilerin ikinci sınava hazırlanırken daha az ertelediğini buldu. Bu bir gözlem çalışması, deney değil; ama deneysel bulgularla tutarlı (bkz. Öz-şefkat).',
    ],
    doIt: [
      'Her göreve bir "ilk adım" yaz: 2 dakikada yapılabilecek kadar küçük. "Türev çalış" değil, "türev kitabını aç, ilk örneği oku".',
      'Zor gelen görevi sevdiğin küçük bir şeyle eşle (bkz. Ödülü yakına getir).',
      'Erteledikten sonra: "Bu oldu, insanlar bunu yapar. Şimdi ne yapabilirim?" Kendini cezalandırmak bir sonraki ertelemeyi kolaylaştırır.',
    ],
    refs: [
      'Steel, P. (2007). The nature of procrastination: A meta-analytic and theoretical review of quintessential self-regulatory failure. Psychological Bulletin, 133(1), 65–94.',
      'Sirois, F. & Pychyl, T. (2013). Procrastination and the priority of short-term mood regulation. Social and Personality Psychology Compass, 7(2), 115–127.',
      'Wohl, M. J. A., Pychyl, T. A. & Bennett, S. H. (2010). I forgive myself, now I can study: How self-forgiveness for procrastinating can reduce future procrastination. Personality and Individual Differences, 48(7), 803–808.',
    ],
  },
  {
    id: 'yeni-baslangic', cat: 'motivasyon', level: 'orta',
    title: 'Yeni başlangıç etkisi ve neden tek başına yetmediği',
    short: '"Bu sefer farklı olacak" hissi gerçek bir etki. Ama sönümlenir; kalıcılığı küçük, tekrarlanan davranışlar sağlar.',
    body: [
      'Dai, Milkman ve Riis (2014), zamansal dönüm noktalarının (yeni hafta, yeni ay, doğum günü, tatil sonrası) insanları hedeflerine yöneltmede gerçek bir etkisi olduğunu gösterdi. Bu tarihlerden sonra "diyet" aramaları, spor salonu ziyaretleri ve hedef taahhütleri artıyor.',
      'Açıklamaları şu: Dönüm noktaları kendimizi "eski ben" ve "yeni ben" diye ayırmamıza yardım ediyor, eski hataları geçmişe bırakmak kolaylaşıyor.',
      'Bu enerji gerçek ama **sönümlenir**. Spor salonu verilerinde artış zamanla eski seviyeye döner. "Bu sefer farklı" hissi değerli bir kıvılcım; onu kalıcı yapan şey küçük ve her gün tekrarlanabilen davranışlar. **Uygulamanın adı buradan geliyor: kıvılcım değil, çıra.**',
    ],
    doIt: [
      'Bugünkü motivasyonunu Pusula\'ya yaz: neden istediğini ve kötü bir günde kendine ne söylemek istediğini. O gün geldiğinde bu metni bugünkü sen yazmış olacaksın.',
      'Kötü giden bir haftadan sonra her pazartesi yeni bir başlangıç. Çıra\'nın ateşi her hafta yeniden yanar; kor ise hep kalır.',
    ],
    refs: ['Dai, H., Milkman, K. L. & Riis, J. (2014). The fresh start effect: Temporal landmarks motivate aspirational behavior. Management Science, 60(10), 2563–2582.'],
    links: [['Pusula\'yı aç', '#/pusula']],
  },
  {
    id: 'izleme', cat: 'motivasyon', level: 'guclu',
    title: 'İlerlemeyi izlemek gerçekten işe yarıyor',
    short: '138 deneyin özeti: İzleme hedefe ulaşmayı artırıyor. Yazıya dökülünce ve paylaşılınca etki büyüyor.',
    body: [
      'Harkin ve ark. (2016), insanları rastgele olarak ilerlemelerini izleyen ya da izlemeyen gruplara ayıran 138 çalışmayı (yaklaşık 20.000 kişi) birleştirdi. İlerlemeyi izlemeyi teşvik eden müdahaleler hedefe ulaşmayı anlamlı biçimde artırdı (d = 0,40).',
      'Etki, izleme **fiziksel olarak kaydedildiğinde** (yazıya döküldüğünde) ve **başkasıyla paylaşıldığında** daha büyüktü.',
      'Bir incelik: Davranışı (ör. çalışma süresi) izlemek davranışı; sonucu (ör. net) izlemek sonucu daha çok etkiledi. İkisini birlikte izlemek mantıklı.',
    ],
    doIt: [
      'Çıra\'da hem odak süresini hem de soru ve net sonuçlarını kaydet.',
      'Haftada bir "Haftalık bakış" yap: 10 dakika, üç soru.',
      'Bir arkadaşınla haftalık özet paylaşmak istersen bir paylaşım paketi oluşturabilirsin.',
    ],
    refs: ['Harkin, B., Webb, T. L., Chang, B. P. I., Prestwich, A., Conner, M., Kellar, I., Benn, Y. & Sheeran, P. (2016). Does monitoring goal progress promote goal attainment? A meta-analysis of the experimental evidence. Psychological Bulletin, 142(2), 198–229.'],
    links: [['Haftalık bakış', '#/haftalik']],
  },
  {
    id: 'hedef', cat: 'motivasyon', level: 'orta',
    title: 'İyi hedef nasıl kurulur?',
    short: 'Belirli ve zorlayıcı hedefler işe yarar; ama yeni ve karmaşık bir şey öğrenirken öğrenme hedefleri daha iyi.',
    body: [
      'Locke ve Latham\'ın onlarca yıllık araştırması, **belirli ve zorlayıcı** hedeflerin "elimden geleni yapacağım" türü belirsiz hedeflerden daha yüksek performans getirdiğini gösteriyor (Locke ve Latham, 2002).',
      'Önemli bir istisna var: **Yeni ve karmaşık bir beceri öğrenirken** yüksek bir sonuç hedefi ("netimi 30\'a çıkaracağım") strateji aramayı engelleyebiliyor. Bu durumda **öğrenme hedefleri** ("türevde 3 soru tipini çözmeyi öğreneceğim") daha iyi sonuç veriyor (Seijts ve Latham, 2001).',
      'Sonuç hedeflerini uzak, davranış ve öğrenme hedeflerini yakın tutmak iyi bir denge.',
    ],
    doIt: [
      'Çıra\'da bir hedefe hem ölçülebilir bir sayı (birim + hedef değer) hem de adımlar ekle.',
      'Her hedef için "Neden önemli?" alanını doldur. Zor an ekranı bunu sana geri gösterir.',
    ],
    refs: [
      'Locke, E. A. & Latham, G. P. (2002). Building a practically useful theory of goal setting and task motivation. American Psychologist, 57(9), 705–717.',
      'Seijts, G. H. & Latham, G. P. (2001). The effect of distal learning, outcome, and proximal goals on a moderately complex task. Journal of Organizational Behavior, 22(3), 291–307.',
    ],
  },
  {
    id: 'odul', cat: 'motivasyon', level: 'orta',
    title: 'Ödülü yakına getir',
    short: 'Uzak ödüller bugünü zor motive eder, DEHB\'de daha da zor. Anında ve görünür küçük ödüller kur.',
    body: [
      'Jackson ve MacKillop\'un (2016) meta-analizi, DEHB\'li bireylerin gecikmeli ödülleri kontrol gruplarına göre daha fazla "iskonto ettiğini" gösterdi (orta büyüklükte etki, d = 0,43). Uzak bir ödül şimdiki an için daha az değerli hissettirir. Bu, "sınav altı ay sonra" bilgisinin bugün neden motive etmediğini kısmen açıklıyor.',
      'Bir çözüm, uzak ödüllü işleri **anında ödüllü** bir şeyle birleştirmek. Milkman, Minson ve Volpp (2014), katılımcıların sevdikleri sesli kitapları yalnızca spor salonunda dinleyebildikleri bir deneyde salon ziyaretlerinin arttığını buldu ("ayartma paketleme"). Etki zamanla azaldı; daha sonraki büyük bir saha çalışmasında (Kirgios ve ark., 2020) da daha küçük ama olumlu bir etki bulundu. Denemesi ucuz bir yöntem.',
      'Görünür ilerleme de bir tür anında ödül: yaptığın işin hemen bir iz bırakması. Çıra\'da Bugün ekranındaki haftalık çubuk ve "Bugün yapılanlar" listesi bu yüzden var.',
    ],
    doIt: [
      'Sadece çalışırken içtiğin özel bir içecek ya da sadece soru çözerken dinlediğin bir çalma listesi gibi küçük eşleşmeler kur.',
      'Büyük hedefi bugüne inen küçük, işaretlenebilir görevlere böl. Her tik küçük bir ödül.',
    ],
    refs: [
      'Jackson, J. N. S. & MacKillop, J. (2016). Attention-deficit/hyperactivity disorder and monetary delay discounting: A meta-analysis of case-control studies. Biological Psychiatry: CNNI, 1(4), 316–325.',
      'Milkman, K. L., Minson, J. A. & Volpp, K. G. M. (2014). Holding the Hunger Games hostage at the gym: An evaluation of temptation bundling. Management Science, 60(2), 283–299.',
      'Kirgios, E. L. ve ark. (2020). Teaching temptation bundling to boost exercise: A field experiment. Organizational Behavior and Human Decision Processes, 161.',
    ],
  },
  {
    id: 'irade', cat: 'motivasyon', level: 'mit',
    title: 'İrade bir pil mi? (Ego tükenmesi)',
    short: '"İrade kullandıkça biter" fikri büyük tekrar çalışmalarında tutmadı. Yorgunluk gerçek; pil modeli değil.',
    body: [
      '1990\'ların sonundan beri çok popüler olan "ego tükenmesi" fikrine göre irade kullandıkça biten bir kaynaktı: Bir şeye direnirsen sonraki işte daha az iraden kalırdı (Baumeister ve ark., 1998).',
      'Hagger ve ark. (2016) bu etkiyi 23 laboratuvarda, 2.000\'den fazla katılımcıyla, önceden kayıtlı ortak bir protokolle test etti. Bulunan etki **sıfıra çok yakındı**. Sonraki büyük çok merkezli çalışmalar da etkiyi ya bulamadı ya da çok küçük buldu (Vohs ve ark., 2021).',
      'Bu, yorgunluğun gerçek olmadığı anlamına gelmiyor; zihinsel olarak yorulduğunu hissetmen gerçek. Ama "iradem bitti, bugün artık yapamam" düşüncesi basit bir pil modeline dayanıyorsa, o model sağlam değil.',
    ],
    doIt: ['"Bitmiş" hissettiğinde kendine sor: Gerçekten yorgun muyum (uyku, açlık), yoksa görev mi itici? İlki için dinlen; ikincisi için görevi küçült.'],
    refs: [
      'Baumeister, R. F., Bratslavsky, E., Muraven, M. & Tice, D. M. (1998). Ego depletion: Is the active self a limited resource? JPSP, 74(5), 1252–1265.',
      'Hagger, M. S. ve ark. (2016). A multilab preregistered replication of the ego-depletion effect. Perspectives on Psychological Science, 11(4), 546–573.',
      'Vohs, K. D. ve ark. (2021). A multisite preregistered paradigmatic test of the ego-depletion effect. Psychological Science, 32(10), 1566–1581.',
    ],
  },
  {
    id: 'zihniyet', cat: 'motivasyon', level: 'sinirli',
    title: 'Büyüme zihniyeti abartıldı mı?',
    short: 'Ortalama etkisi çok küçük ve tartışmalı. "Zihniyetini değiştir, her şey değişir" iddiası desteklenmiyor.',
    body: [
      '"Zekâ geliştirilebilir" inancını aşılayan kısa müdahaleler bir dönem eğitimde devrim gibi sunuldu.',
      'Sonraki meta-analizler daha temkinli. Sisk ve ark. (2018) akademik başarıya ortalama etkiyi çok küçük buldu. Macnamara ve Burgoyne (2023) 63 çalışmayı inceledi; tasarım ve raporlamada ciddi eksikler ve yayın yanlılığı işaretleri buldu, görünen etkilerin büyük kısmının bu sorunlardan kaynaklanabileceği sonucuna vardı.',
      'Öte yandan Burnette ve ark. (2023), etkinin bazı gruplarda (ör. akademik olarak risk altındaki öğrencilerde) anlamlı olabileceğini savunuyor. Tartışma sürüyor; ama büyük vaatler kanıtla desteklenmiyor.',
    ],
    doIt: [
      '"Yapabilirim" inancı tek başına yetmez. Strateji (bu kütüphanedeki yöntemler), pratik ve geri bildirim gerekir.',
      'Takıldığında "yeteneğim yok" yerine "henüz doğru yöntemi bulmadım" demek yine de daha işlevsel bir soru sordurur: Neyi farklı deneyebilirim?',
    ],
    refs: [
      'Sisk, V. F., Burgoyne, A. P., Sun, J., Butler, J. L. & Macnamara, B. N. (2018). To what extent and under which circumstances are growth mind-sets important to academic achievement? Psychological Science, 29(4), 549–571.',
      'Macnamara, B. N. & Burgoyne, A. P. (2023). Do growth mindset interventions impact students\' academic achievement? Psychological Bulletin, 149(3–4), 133–173.',
      'Burnette, J. L. ve ark. (2023). A systematic review and meta-analysis of growth mindset interventions: For whom, how, and why might such interventions work? Psychological Bulletin, 149(3–4), 174–205.',
    ],
  },

  // ------------------------------------------------------------------ DEHB
  {
    id: 'dehb-nedir', cat: 'dehb', level: 'guclu',
    title: 'DEHB: tembellik değil, öz-düzenleme farklılığı',
    short: 'DEHB büyük ölçüde kalıtsal, nörogelişimsel bir durum. Dış destekler hile değil, gözlük gibi.',
    body: [
      'DEHB nörogelişimsel bir durumdur. Dünya DEHB Federasyonu\'nun Uluslararası Uzlaşı Bildirgesi (Faraone ve ark., 2021) 208 kanıta dayalı sonucu bir araya getirir ve DEHB\'nin gerçek, geçerli ve tedavi edilebilir bir durum olduğunu vurgular.',
      'İkiz çalışmalarına göre DEHB\'nin kalıtsallığı ortalama **yaklaşık %74** (Faraone ve Larsson, 2019). Yani bu bir karakter zayıflığı ya da yetiştirilme biçiminin sonucu değil.',
      'Russell Barkley\'nin etkili **kuramsal modeline** göre DEHB "ne yapacağını bilmemek" değil, **bildiğini doğru zamanda yapabilmek** sorunudur: Zaman, motivasyon ve dikkatin içeriden düzenlenmesi zorlaşır. Bu modelden çıkan pratik ilke: Bilgiyi, zamanı ve motivasyonu **dışsallaştır**; görünür kıl ve işin yapıldığı yere koy. (Bu bir model; her ayrıntısı kanıtlanmış bir gerçek değil.)',
    ],
    doIt: [
      'Dış destekler hile değil, gözlük gibi: görünür zamanlayıcı, yazılı plan, tek bir görev listesi.',
      'Çıra\'yı hafızanın dışarıdaki parçası gibi kullan. Aklında tutmaya çalışma, yaz.',
    ],
    refs: [
      'Faraone, S. V. ve ark. (2021). The World Federation of ADHD International Consensus Statement: 208 evidence-based conclusions about the disorder. Neuroscience & Biobehavioral Reviews, 128, 789–818.',
      'Faraone, S. V. & Larsson, H. (2019). Genetics of attention deficit hyperactivity disorder. Molecular Psychiatry, 24(4), 562–575.',
      'Barkley, R. A. (1997). Behavioral inhibition, sustained attention, and executive functions: Constructing a unifying theory of ADHD. Psychological Bulletin, 121(1), 65–94.',
    ],
  },
  {
    id: 'ilac', cat: 'dehb', level: 'guclu',
    title: 'İlaç ne yapar, ne yapmaz?',
    short: 'İlaç "yapabilmeyi" kolaylaştırır. Ne kadar öğrendiğini ise büyük ölçüde nasıl çalıştığın belirler.',
    body: [
      'Metilfenidat, DEHB belirtilerini azaltmada en çok çalışılmış ilaçlardan biri. Çift-kör çalışmaları birleştiren büyük bir ağ meta-analizi (Cortese ve ark., 2018), metilfenidatın kısa vadede belirtileri plaseboya göre anlamlı biçimde azalttığını gösterdi.',
      'Ama şu çalışma, ilacın neyi değiştirip neyi değiştirmediğini çok net gösteriyor: Pelham ve ark. (2022), DEHB tanılı 173 çocuğa (7–12 yaş) yaz okulunda üçer haftalık iki öğretim dönemi boyunca sırayla OROS-metilfenidat (Concerta\'nın etken maddesi ve salım sistemi) ve plasebo verdi. İlaç, ders içi iş miktarını ve sınıf davranışını **her gün büyük ölçüde** iyileştirdi. Ancak çocukların öğrendiği içerik miktarı ilaçla ve plaseboyla **aynıydı**.',
      'Yorum: İlaç **yapabilmeyi** kolaylaştırır: oturmayı, başlamayı, sürdürmeyi. Ama **ne kadar öğrendiğini** büyük ölçüde nasıl çalıştığın belirler. İlaçlı bir saat tekrar okumayla geçerse, tekrar okuma kadar verimlidir. İlaç ve iyi yöntem (test, aralıklı tekrar) birlikte anlamlı.',
      'Concerta uzun etkili bir metilfenidat formu. Üretici bilgilerine göre günde bir kez sabah alınır ve etkisinin gün boyu (yaklaşık 12 saate kadar) sürmesi hedeflenir; seyri kişiden kişiye değişir. Prospektüste sık bildirilen yan etkiler arasında iştah azalması, uyku güçlüğü ve baş ağrısı var.',
    ],
    doIt: [
      'Çıra\'da ilaç saatini isteğe bağlı olarak check-in\'e ekleyebilirsin (Ayarlar). Yeterli veri olunca Gidişat, odak oturumlarının ilaçtan sonraki saatlere göre dağılımını gösterir. Bu, en zor işleri hangi saatlere koyacağını görmene yardım edebilir.',
      'Uyku, iştah ya da ruh hâlinde fark ettiğin değişiklikleri not et ve doktorunla paylaş.',
    ],
    caution: [
      'Pelham çalışması çocuklarla ve kısa öğretim dönemleriyle yapıldı; yetişkinlere ve uzun vadeye doğrudan genellenemez.',
      '**Doz, saat, ilacı bırakma ya da değiştirme kararlarını kendi başına verme.** Bunlar doktorunla konuşulacak konular. Çıra yalnızca kendi gözlemlerini kaydetmen için.',
    ],
    refs: [
      'Cortese, S. ve ark. (2018). Comparative efficacy and tolerability of medications for attention-deficit hyperactivity disorder in children, adolescents, and adults: a systematic review and network meta-analysis. The Lancet Psychiatry, 5(9), 727–738.',
      'Pelham, W. E. ve ark. (2022). The effect of stimulant medication on the learning of academic curricula in children with ADHD: A randomized crossover study. Journal of Consulting and Clinical Psychology, 90(5).',
      'CONCERTA (OROS metilfenidat) kısa ürün bilgisi / kullanma talimatı.',
    ],
  },
  {
    id: 'zaman', cat: 'dehb', level: 'orta',
    title: 'Zaman körlüğü: neden her şey planladığımdan uzun sürüyor?',
    short: 'Herkes süreleri hafife alır; DEHB\'de zaman algısı daha da az isabetli. Çözüm: görünür zaman + kendi verinle düzeltme.',
    body: [
      'Herkes planlama yanılgısına düşer. Buehler, Griffin ve Ross\'un (1994) çalışmasında öğrenciler bitirme tezlerini ortalama 34 günde bitireceklerini tahmin etti; gerçek ortalama 55 gündü ve yalnızca yaklaşık %30\'u tahmin ettiği sürede bitirdi.',
      'DEHB\'de bu daha belirgin olabilir. Zheng ve ark.\'nın (2022) meta-analizi, DEHB\'li çocuk ve ergenlerin zamanı daha az isabetli ve daha az tutarlı algıladığını gösterdi. Halk arasında buna "zaman körlüğü" deniyor; bilimsel bir terim değil ama deneyimi iyi anlatıyor.',
      'İşe yarayan iki şey var: **zamanı görünür kılmak** (geri sayan bir zamanlayıcı) ve **tahminini kendi verinle düzeltmek**. Kruger ve Evans (2004), bir işi alt adımlarına ayırarak tahmin etmenin tahminleri daha gerçekçi yaptığını buldu.',
    ],
    doIt: [
      'Çıra\'da görev eklerken tahmini süre gir. Odak zamanlayıcısıyla çalıştıkça gerçek süre otomatik birikir. Gidişat ekranı kişisel "tahmin çarpanını" hesaplar: 1,6 çıkarsa, planlarken tahminini 1,6 ile çarp.',
      'Büyük işleri en az 3 alt adıma böl ve her adımı ayrı tahmin et.',
    ],
    refs: [
      'Buehler, R., Griffin, D. & Ross, M. (1994). Exploring the "planning fallacy": Why people underestimate their task completion times. JPSP, 67(3), 366–381.',
      'Zheng, Q., Wang, X., Chiu, K. Y. & Shum, K. K. (2022). Time perception deficits in children and adolescents with ADHD: A meta-analysis. Journal of Attention Disorders, 26(2), 267–281.',
      'Kruger, J. & Evans, M. (2004). If you don\'t want to be late, enumerate: Unpacking reduces the planning fallacy. JESP, 40(5), 586–598.',
    ],
    links: [['Gidişat\'a bak', '#/gidisat']],
  },
  {
    id: 'baslamak', cat: 'dehb', level: 'sinirli',
    title: 'Başlamak neden bu kadar zor? (5 dakika kuralı)',
    short: 'Asıl duvar çoğu zaman başlamak. "Sadece 5 dakika"nın doğrudan kanıtı zayıf ama mantığı sağlam bulgulara dayanıyor.',
    body: [
      'Birçok kişi için asıl zorluk çalışmayı sürdürmek değil, **başlamak**. Bunun tek bir nedeni yok ama birkaç sağlam bulgu aynı yöne işaret ediyor: Görev itici geldiğinde kaçınma kısa vadede rahatlatır (bkz. Erteleme) ve DEHB\'de uzak ödüllerin motive etme gücü daha zayıftır (bkz. Ödülü yakına getir).',
      '"Sadece 5 dakika yapacağım" yaklaşımının **doğrudan** bilimsel testi zayıf. Mantığı ise bu bulgularla uyumlu: Görevi itici olmaktan çıkaracak kadar küçültür ve ilk küçük başarıyı hemen verir. Önemli bir ayrıntı: Devam etmek zorunda olmadığını gerçekten bilmen gerekir, yoksa beyin bu numarayı fark eder.',
      'Benzer bir mantık, depresyon tedavisinde etkinliği iyi gösterilmiş **davranışsal aktivasyon** yönteminde de var: Motivasyonun gelmesini beklemek yerine küçük bir eylemle başlamak (Ekers ve ark., 2014). Bu çalışmalar ders çalışma üzerine değil; ilkeyi ödünç alıyoruz, kanıtı değil.',
    ],
    doIt: [
      'Odak ekranındaki "Sadece 5 dk" bunun için. 5 dakika sonra Çıra sana sorar; bıraksan bile o 5 dakika kaydedilir ve ateşe eklenir.',
      'Her görevin bir "ilk adımı" olsun ve ilk adım gerçekten gülünç derecede küçük olsun.',
    ],
    refs: [
      'Ekers, D. ve ark. (2014). Behavioural activation for depression; an update of meta-analysis of effectiveness and sub group analysis. PLoS ONE, 9(6), e100100.',
      'Steel, P. (2007). Psychological Bulletin, 133(1).',
      'Jackson, J. N. S. & MacKillop, J. (2016). Biological Psychiatry: CNNI, 1(4).',
    ],
    links: [['5 dakika başlat', '#/odak?mod=m5']],
  },
  {
    id: 'bdt', cat: 'dehb', level: 'orta',
    title: 'DEHB için BDT: beceriler öğrenilebilir',
    short: 'İlaç kullanan yetişkinlerde bile planlama ve organizasyon becerisi eğitimi ek fayda sağladı.',
    body: [
      'Safren ve ark. (2010), ilaç kullandığı hâlde belirtileri süren 86 yetişkini iki gruba ayırdı: 12 seans bilişsel davranışçı terapi (BDT) ya da 12 seans gevşeme eğitimi ve destek. BDT grubunda tedaviye yanıt verenlerin oranı belirgin biçimde daha yüksekti (bir ölçekte %53\'e %23, diğerinde %67\'ye %33) ve kazanımlar 6 ve 12 ay sonra da korundu.',
      'Programın içeriği oldukça pratik: tek bir takvim ve görev sistemi kullanmak, büyük işleri küçük adımlara bölmek, dikkat dağınıklığını azaltma becerileri (aklına gelen başka bir şeyi yazıp sonraya ertelemek gibi) ve işe yaramayan düşünceleri yeniden değerlendirmek.',
      'Bu şunu söylüyor: Organizasyon becerileri DEHB\'de bir "karakter" meselesi değil; öğrenilebilen ve pratikle gelişen beceriler.',
    ],
    doIt: [
      'Çıra\'daki karşılıkları: tek görev listesi (Plan › Görevler), her görevin ilk adımı, odak sırasında Park Alanı ve Zor an ekranı.',
      'Profesyonel destek almak istersen yetişkin DEHB\'de BDT deneyimi olan bir uzman ara.',
    ],
    refs: ['Safren, S. A. ve ark. (2010). Cognitive behavioral therapy vs relaxation with educational support for medication-treated adults with ADHD and persistent symptoms: A randomized controlled trial. JAMA, 304(8), 875–880.'],
  },
  {
    id: 'birlikte', cat: 'dehb', level: 'sinirli',
    title: 'Birlikte çalışmak (body doubling)',
    short: 'DEHB topluluklarında çok popüler ama bu adla neredeyse hiç araştırılmamış.',
    body: [
      'Biri yanında (ya da görüntülü olarak) kendi işini yaparken çalışmak DEHB topluluklarında çok popüler. Pek çok kişi işe yaradığını söylüyor.',
      'Ancak bu adla yapılmış kontrollü araştırma neredeyse yok. Bilinen en yakın bulgu, psikolojinin en eski konularından **sosyal kolaylaştırma**: Başkalarının varlığı basit ve iyi öğrenilmiş işlerde performansı artırma, karmaşık ve yeni işlerde düşürme eğiliminde (Zajonc, 1965; Bond ve Titus, 1983).',
      'Yani rutin işler (soru tekrarı, ödev, düzenleme) için denemeye değer; yeni ve zor bir konuyu ilk kez öğrenirken yalnız çalışmak daha iyi olabilir. Bu bir çıkarım, kanıtlanmış bir kural değil.',
    ],
    doIt: ['Bir arkadaşınla sessiz, görüntülü bir "çalışma odası" dene. Bu oturumlara not düş ve odak puanlarını karşılaştır.'],
    refs: [
      'Zajonc, R. B. (1965). Social facilitation. Science, 149(3681), 269–274.',
      'Bond, C. F. & Titus, L. J. (1983). Social facilitation: A meta-analysis of 241 studies. Psychological Bulletin, 94(2), 265–292.',
    ],
  },

  // ------------------------------------------------------------------ DUYGU
  {
    id: 'isim', cat: 'duygu', level: 'orta',
    title: 'Duyguya isim koymak',
    short: 'Duygunu kelimeyle adlandırmak, yoğunluğunu biraz düşürebilir. Maliyeti sıfır.',
    body: [
      'Lieberman ve ark. (2007), katılımcılar duygusal yüz ifadelerine bakarken beyin aktivitelerini ölçtü. Duyguyu **kelimeyle adlandırmak** ("kızgın", "korkmuş"), sadece bakmaya göre amigdala tepkisini azalttı ve beynin düzenlemeyle ilişkili ön bölgelerindeki aktiviteyi artırdı.',
      'Torre ve Lieberman (2018) bu bulguları derleyerek "duygu etiketlemenin" örtük bir duygu düzenleme biçimi olduğunu öne sürdü: Duyguyu bastırmaya ya da yeniden yorumlamaya çalışmasan bile, adını koymak yoğunluğunu biraz düşürebiliyor.',
      'Sınır: Bunlar çoğunlukla laboratuvar bulguları; günlük hayattaki etkinin büyüklüğü daha az biliniyor.',
    ],
    doIt: ['Zor an ekranında hissettiğin duygunun adını seç. "Kötüyüm" yerine daha özel bir kelime ("kırgınım", "gerginim", "yetersiz hissediyorum") bulmaya çalış.'],
    refs: [
      'Lieberman, M. D. ve ark. (2007). Putting feelings into words: Affect labeling disrupts amygdala activity in response to affective stimuli. Psychological Science, 18(5), 421–428.',
      'Torre, J. B. & Lieberman, M. D. (2018). Putting feelings into words: Affect labeling as implicit emotion regulation. Emotion Review, 10(2), 116–124.',
    ],
    links: [['Zor an', '#/zor']],
  },
  {
    id: 'ofke', cat: 'duygu', level: 'guclu',
    title: 'Öfkeyi "boşaltmak" işe yaramaz',
    short: 'Yastığa vurmak öfkeyi azaltmıyor. Bedeni yavaşlatan şeyler (yavaş nefes, gevşeme) azaltıyor.',
    body: [
      'Yaygın inanç: Öfkeni bir yastığa vurarak ya da bağırarak "boşaltırsan" rahatlarsın. Bushman (2002) bunu test etti: Öfkelendirilen katılımcılardan, kendisini kışkırtan kişiyi düşünerek kum torbasına vuranlar sonrasında **en saldırgan** grup oldu. Hiçbir şey yapmayanlar daha iyi durumdaydı.',
      'Kjærvik ve Bushman\'ın (2024) 154 çalışmayı ve 10.000\'den fazla katılımcıyı kapsayan meta-analizi tabloyu netleştirdi: **Uyarılmayı azaltan** etkinlikler (yavaş nefes, gevşeme, mindfulness, yavaş yoga) öfkeyi ve saldırganlığı güvenilir biçimde azalttı. **Uyarılmayı artıran** etkinlikler (ör. koşu) ortalamada etkisizdi; bazı top oyunları gibi sosyal etkinlikler hafif olumlu etkiler gösterdi.',
      'Biri canını sıktığında ilk iş, bedenin alarmını kısmak. Karar vermek, cevap yazmak, konuşmak, hepsi bundan sonra.',
    ],
    doIt: [
      'Zor an › "Biri canımı sıktı" yolunu kullan: önce duygunun adı, sonra 1 dakikalık nefes.',
      'Öfkeliyken mesaj yazmak zorundaysan yaz ama gönderme. Defter\'e kaydet, bir saat sonra tekrar bak.',
    ],
    refs: [
      'Bushman, B. J. (2002). Does venting anger feed or extinguish the flame? Catharsis, rumination, distraction, anger, and aggressive responding. Personality and Social Psychology Bulletin, 28(6), 724–731.',
      'Kjærvik, S. L. & Bushman, B. J. (2024). A meta-analytic review of anger management activities that increase or decrease arousal: What fuels or douses rage? Clinical Psychology Review, 109.',
    ],
    links: [['Zor an', '#/zor']],
  },
  {
    id: 'nefes', cat: 'duygu', level: 'sinirli',
    title: 'Döngüsel iç çekme: kısa bir nefes egzersizi',
    short: 'Uzun nefes vermeye odaklanan 5 dakikalık bir egzersiz, bir çalışmada ruh hâlini meditasyondan fazla iyileştirdi.',
    body: [
      'Balban ve ark. (2023), 111 kişiyi bir ay boyunca günde 5 dakika farklı nefes egzersizleri ya da mindfulness meditasyonu yapacak gruplara ayırdı. **Döngüsel iç çekme** (burundan nefes al, tepede kısa bir ek nefes daha al, ağızdan yavaş ve uzun ver) yapan grup, meditasyon grubuna göre ruh hâlinde daha fazla iyileşme ve dinlenme hâlindeki solunum hızında daha fazla düşüş gösterdi.',
      'Sınırlar: Tek bir çalışma ve karşılaştırma grubu da aktif bir yöntemdi (meditasyon). Yani "hiçbir şey yapmamaktan" ne kadar iyi olduğunu bu çalışma göstermiyor. Uzun vadeli ya da klinik etkileri bilinmiyor.',
      'Daha genel ve daha sağlam bulgu: Yavaş nefes gibi uyarılmayı azaltan teknikler öfkeyi azaltmada etkili (bkz. Öfkeyi boşaltmak).',
    ],
    doIt: [
      'Zor an ekranındaki nefes animasyonunu takip et: Çember büyürken burundan al, tepede kısa bir ek nefes, çember küçülürken ağızdan yavaşça ver.',
      'Başın dönerse dur ve normal nefesine dön.',
    ],
    refs: ['Balban, M. Y. ve ark. (2023). Brief structured respiration practices enhance mood and reduce physiological arousal. Cell Reports Medicine, 4(1), 100895.'],
    links: [['Nefes egzersizi', '#/zor?yol=nefes']],
  },
  {
    id: 'kaygi', cat: 'duygu', level: 'sinirli',
    title: 'Sınav kaygısı: ne biliniyor, ne bilinmiyor?',
    short: 'Ünlü "kaygını yazarsan puanın artar" bulgusu tekrarlanamadı. Daha sağlam olan: gerçek koşullarda pratik ve BDT temelli yöntemler.',
    body: [
      '**Kaygıyı yazmak:** Ramirez ve Beilock (2011), sınavdan hemen önce 10 dakika boyunca sınavla ilgili endişelerini yazan kaygılı öğrencilerin daha iyi performans gösterdiğini Science dergisinde bildirdi. Ancak 2018\'deki büyük Sosyal Bilimler Replikasyon Projesi\'nde (Camerer ve ark.) bu bulgu **tekrarlanamadı**. Denemek zararsız ama "kanıtlanmış" değil.',
      '**Kaygıyı yeniden yorumlamak:** Jamieson ve ark. (2010), sınav öncesi hissedilen fiziksel uyarılmanın (çarpıntı, gerginlik) performansa yardım edebileceği bilgisi verilen öğrencilerin GRE matematik bölümünde daha iyi yaptığını buldu. Sonuçlar koşullara bağlı.',
      '**Daha sağlam olan:** Test kaygısı için bilişsel-davranışçı yöntemler ve sistematik duyarsızlaştırma gibi müdahaleler meta-analizlerde etkili bulunmuş (ör. Ergene, 2003). Pratik açıdan, deneme sınavlarını gerçek koşullarda (süre, ortam) çözmek hem öğrenme (test etkisi) hem alışma sağlar.',
    ],
    doIt: [
      'Zor an › "Kaygılıyım" yolunda önce nefes, sonra isteğe bağlı kısa bir kaygı yazısı var. Yazdıkların Defter\'de "Kaygı yazısı" olarak saklanır; istersen silebilirsin.',
      'Deneme sınavlarını gerçek süreyle çöz; sınav günündeki "bilinmeyen" azalsın.',
    ],
    caution: ['Panik atak, uykuyu ve iştahı bozan yoğun kaygı ya da günlük hayatı zorlaştıran bir durum varsa bir ruh sağlığı uzmanından destek almak en doğru adım.'],
    refs: [
      'Ramirez, G. & Beilock, S. L. (2011). Writing about testing worries boosts exam performance in the classroom. Science, 331(6014), 211–213.',
      'Camerer, C. F. ve ark. (2018). Evaluating the replicability of social science experiments in Nature and Science between 2010 and 2015. Nature Human Behaviour, 2, 637–644.',
      'Jamieson, J. P., Mendes, W. B., Blackstock, E. & Schmader, T. (2010). Turning the knots in your stomach into bows: Reappraising arousal improves performance on the GRE. JESP, 46(1), 208–212.',
      'Ergene, T. (2003). Effective interventions on test anxiety reduction: A meta-analysis. School Psychology International, 24(3), 313–328.',
    ],
  },
  {
    id: 'sefkat', cat: 'duygu', level: 'orta',
    title: 'Öz-şefkat yumuşaklık değil',
    short: 'Başarısızlıktan sonra kendine anlayışla yaklaşanlar, bir sonraki sınava daha uzun çalıştı.',
    body: [
      'Çoğumuz kendimize sert davranmanın bizi motive ettiğine inanırız. Breines ve Chen (2012) bunu deneyle test etti: Zor bir testte başarısız olan öğrencilerden bir kısmına başarısızlığa öz-şefkatle ("bu herkesin başına gelebilir" bakışıyla) yaklaşmaları söylendi. Bu öğrenciler bir sonraki test için **daha uzun süre çalıştı**.',
      'Kristin Neff\'in tanımıyla öz-şefkat üç parçadan oluşur: kendine nezaket, ortak insanlık (zorlanan tek kişi sen değilsin) ve yaşadığını abartmadan fark etmek. Kendine acımak ya da sorumluluktan kaçmak değildir.',
      'Ertelemeyle ilişkisi: Wohl ve ark. (2010), ertelediği için kendini affeden öğrencilerin bir sonraki sınavda daha az ertelediğini buldu. Kendini suçlamak kötü hissettirir; kötü hissetmek de ertelemenin yakıtıdır.',
    ],
    doIt: [
      'Kötü bir günün ardından kendine, aynı durumdaki yakın bir arkadaşına söyleyeceğin cümleyi söyle.',
      'Pusula\'daki "Geçmiş benden mektup"u iyi bir günde, kötü gündeki kendin için yaz.',
    ],
    refs: [
      'Breines, J. G. & Chen, S. (2012). Self-compassion increases self-improvement motivation. Personality and Social Psychology Bulletin, 38(9), 1133–1143.',
      'Neff, K. D. (2003). Self-compassion: An alternative conceptualization of a healthy attitude toward oneself. Self and Identity, 2(2), 85–101.',
      'Wohl, M. J. A., Pychyl, T. A. & Bennett, S. H. (2010). Personality and Individual Differences, 48(7).',
    ],
    links: [['Pusula\'yı aç', '#/pusula']],
  },

  // ------------------------------------------------------------------ MİTLER
  {
    id: 'ogrenme-stilleri', cat: 'mit', level: 'mit',
    title: 'Öğrenme stilleri (görsel / işitsel)',
    short: '"Ben görsel öğrenirim" fikri çok yaygın ama doğru biçimde test edildiğinde desteklenmiyor.',
    body: [
      '"Ben görsel öğreniyorum, o işitsel" fikri çok yaygın. İddia şu: Öğretim kişinin stiline uyarsa daha iyi öğrenir ("eşleştirme hipotezi").',
      'Pashler ve ark. (2008), bu iddiayı doğru biçimde test edebilecek deney tasarımlarını taradı; bu tasarımı kullanan çok az çalışma buldu ve bunların iddiayı **desteklemediğini** gösterdi. Sonraki çalışmalar da benzer sonuçlara ulaştı.',
      'Doğru olan başka bir şey: **İçeriğe** uygun format işe yarar. Coğrafya için harita, dil için sesli tekrar, matematik için çözerek çalışmak. Bu senin "stilin" değil, konunun doğası.',
    ],
    doIt: ['Kendini tek bir "stile" kilitleme. En etkili genel yöntemler (test, aralıklı tekrar) herkes için geçerli.'],
    refs: ['Pashler, H., McDaniel, M., Rohrer, D. & Bjork, R. (2008). Learning styles: Concepts and evidence. Psychological Science in the Public Interest, 9(3), 105–119.'],
  },
  {
    id: 'beyin-mitleri', cat: 'mit', level: 'mit',
    title: 'Üç hızlı beyin miti',
    short: '%10\'unu kullanırız, sol beyinli/sağ beyinli insanlar, Mozart etkisi: Üçü de desteklenmiyor.',
    body: [
      '**"Beynimizin %10\'unu kullanırız."** Beyin görüntüleme çalışmaları, gün içinde beynin neredeyse tüm bölgelerinin aktif olduğunu gösteriyor. Küçük bir bölgedeki hasar bile belirgin sorunlar yaratabiliyor; kullanılmayan bir %90 yok (Howard-Jones, 2014).',
      '**"Sol beyinli (mantıklı) ve sağ beyinli (yaratıcı) insanlar vardır."** Bazı işlevlerin bir yarıküreye daha çok dayandığı doğru (ör. dil çoğu kişide solda). Ama Nielsen ve ark. (2013), 1.000\'den fazla kişinin beyin taramasında insanların genel olarak "sol ya da sağ baskın" olduğuna dair kanıt bulamadı.',
      '**"Mozart dinlemek zekâyı artırır."** Orijinal bulgu kısa süreli ve dar bir uzamsal görevle ilgiliydi. Pietschnig, Voracek ve Formann\'ın (2010) meta-analizi, Mozart\'a özgü bir etki olmadığını gösterdi.',
    ],
    refs: [
      'Howard-Jones, P. A. (2014). Neuroscience and education: myths and messages. Nature Reviews Neuroscience, 15(12), 817–824.',
      'Nielsen, J. A., Zielinski, B. A., Ferguson, M. A., Lainhart, J. E. & Anderson, J. S. (2013). An evaluation of the left-brain vs. right-brain hypothesis with resting state functional connectivity MRI. PLoS ONE, 8(8), e71275.',
      'Pietschnig, J., Voracek, M. & Formann, A. K. (2010). Mozart effect–Shmozart effect: A meta-analysis. Intelligence, 38(3), 314–323.',
    ],
  },
];

export const articleById = id => ARTICLES.find(a => a.id === id);

// Bugün ekranı için: tarihe göre dönen, tekrar etmeyen bir yazı
export function articleOfDay(dayKey) {
  const pool = ARTICLES.filter(a => a.cat !== 'temel');
  let hsh = 0;
  for (const ch of dayKey) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[hsh % pool.length];
}

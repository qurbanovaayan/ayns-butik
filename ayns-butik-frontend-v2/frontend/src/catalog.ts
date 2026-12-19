// Real qadın geyimləri şəkilləri (birbaşa sürətli Unsplash CDN linkləri)
export const photo = (id: string, w = 720) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`

export type CatalogItem = { title: string; price: number; category: string; image: string; description: string }

export const CATALOG: CatalogItem[] = [
  // Donlar
  { category: 'Donlar', title: 'Çiçəkli yaz donu', price: 72, image: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=720&q=80', description: 'Yüngül parça, yarıqlı model. Yay görüşləri və gəzintilər üçün.' },
  { category: 'Donlar', title: 'Bordo axşam donu', price: 115, image: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=720&q=80', description: 'Zərif kəsim, təntənəli günlər üçün parlaq rəng.' },
  { category: 'Donlar', title: 'Ağ yay donu', price: 68, image: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=720&q=80', description: 'Qısa, rahat və təmiz görünüş. Hər gün üçün ideal.' },
  { category: 'Donlar', title: 'Zərif midi don', price: 89, image: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=720&q=80', description: 'Yumşaq düşən parça, zərif bel kəsimi ilə.' },
  { category: 'Donlar', title: 'Klassik qara kokteyl donu', price: 96, image: 'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=720&q=80', description: 'Sadə və şık. Xüsusi gecələr və dəvətlər üçün.' },

  // Ətəklər
  { category: 'Ətəklər', title: 'Plisse bej midi ətək', price: 58, image: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&w=720&q=80', description: 'Yüksək belli, axıcı plisse kəsimli zərif midi ətək.' },
  { category: 'Ətəklər', title: 'Saten qara midi ətək', price: 64, image: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=720&q=80', description: 'Klassik qara, ofis və axşam kombinləri üçün.' },
  { category: 'Ətəklər', title: 'Cins mini ətək', price: 42, image: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=720&q=80', description: 'Rahat denim, hər kofta ilə uyğun gəlir.' },
  { category: 'Ətəklər', title: 'Çiçək naxışlı uzun ətək', price: 54, image: 'https://images.unsplash.com/photo-1577900232427-18219b9166a0?auto=format&fit=crop&w=720&q=80', description: 'Axıcı parça, yumşaq çiçək naxışı.' },

  // Koftalar
  { category: 'Koftalar', title: 'İpək toxumalı ağ kofta', price: 49, image: 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=720&q=80', description: 'Nəfəs alan yüngül parçadan hazırlanmış klassik kofta.' },
  { category: 'Koftalar', title: 'Pudra çəhrayı trikotaj kofta', price: 45, image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=720&q=80', description: 'Yumşaq toxunma, sərin günlər üçün zərif seçim.' },
  { category: 'Koftalar', title: 'Krem toxuma sviter', price: 56, image: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=720&q=80', description: 'Rahat kəsim, cins və ətəklə mükəmməl kombin.' },
  { category: 'Koftalar', title: 'Klassik zolaqlı kofta', price: 39, image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=720&q=80', description: 'Gündəlik rahat üslub üçün pambıq kofta.' },

  // Şalvarlar
  { category: 'Şalvarlar', title: 'Palazzo yüksək belli şalvar', price: 69, image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=720&q=80', description: 'Geniş balaqlı, zərif görünüşlü klassik parça şalvar.' },
  { category: 'Şalvarlar', title: 'Qara klassik cins şalvar', price: 59, image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=720&q=80', description: 'Rahat kəsim, ağ köynəklə klassik kombin.' },

  // Ayaqqabılar
  { category: 'Ayaqqabılar', title: 'Klassik bej dikdaban ayaqqabı', price: 95, image: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=720&q=80', description: 'Zərif topuq, hər geyimlə uyğun gəlir.' },
  { category: 'Ayaqqabılar', title: 'Ağ minimalist gündəlik ked', price: 78, image: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=720&q=80', description: 'Rahat və dayanıqlı gündəlik ayaqqabı.' },
  { category: 'Ayaqqabılar', title: 'Qara zərif topuqlu ayaqqabı', price: 89, image: 'https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?auto=format&fit=crop&w=720&q=80', description: 'Axşam və xüsusi günlər üçün şık seçim.' },

  // Üst geyimlər
  { category: 'Üst geyimlər', title: 'Krem klassik trençkot', price: 145, image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=720&q=80', description: 'Payız və yaz mövsümü üçün kəmərli klassik trençkot.' },
  { category: 'Üst geyimlər', title: 'Bej pencək (Blazer)', price: 110, image: 'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=720&q=80', description: 'Ofis və gündəlik şık görünüş üçün klassik pencək.' },

  // Çantalar
  { category: 'Çantalar', title: 'Zəncir saplı karamel dəri çanta', price: 85, image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=720&q=80', description: 'Qızılı metal detallı, çiyində və əldə daşınan zərif çanta.' },

  // Aksesuarlar
  { category: 'Aksesuarlar', title: 'Mirvari detallı qızılı boyunbağı', price: 34, image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=720&q=80', description: 'Zərif mirvari detallı gündəlik və ziyafət aksesuarı.' }
]

export const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=600&q=80'
]

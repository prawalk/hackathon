(function () {
  'use strict';

  // [GROUP 1: STATIC CROP MEDIA & OFFLINE FALLBACK DATASETS]
  // Contribution: Supplies verified Unsplash crop photography and pre-loaded Nepali trade/market data for offline Live Server use.
  const TOKEN_KEY = 'agripulse_jwt_token';
  const USER_KEY = 'agripulse_user_profile';
  const THEME_KEY = 'agripulse_theme';
  const LOCAL_USERS_KEY = 'agripulse_local_accounts';

  // Comprehensive 49-crop Nepali Agricultural Catalog grouped by category
  const CROP_CATEGORY_LABELS = {
    grains: { en: 'Grains & Pulses', ne: 'अन्न र दलहन' },
    vegetables: { en: 'Vegetables', ne: 'तरकारी' },
    fruits: { en: 'Fruits', ne: 'फलफूल' },
    spices: { en: 'Spices & Herbs', ne: 'मसला' },
  };

  const CROP_CATALOG = [
    // Grains & Pulses (अन्न र दलहन)
    { category: 'grains', value: 'Paddy (Rice)', en: 'Paddy (Rice)', ne: 'धान' },
    { category: 'grains', value: 'Wheat', en: 'Wheat', ne: 'गहुँ' },
    { category: 'grains', value: 'Maize', en: 'Maize', ne: 'मकै' },
    { category: 'grains', value: 'Millet', en: 'Millet', ne: 'कोदो' },
    { category: 'grains', value: 'Lentils (Musuro)', en: 'Lentils (Musuro)', ne: 'मसुरो दाल' },
    { category: 'grains', value: 'Black Gram (Maas)', en: 'Black Gram (Maas)', ne: 'मासको दाल' },
    { category: 'grains', value: 'Soybean', en: 'Soybean', ne: 'भटमास' },
    { category: 'grains', value: 'Mustard Seed', en: 'Mustard Seed', ne: 'तोरी' },

    // Vegetables (तरकारी)
    { category: 'vegetables', value: 'Tomato (Local)', en: 'Tomato (Local)', ne: 'गोलभेडा (लोकल)' },
    { category: 'vegetables', value: 'Tomato (Tunnel)', en: 'Tomato (Tunnel)', ne: 'गोलभेडा (टनेल)' },
    { category: 'vegetables', value: 'Potato (Red)', en: 'Potato (Red)', ne: 'आलु (रातो)' },
    { category: 'vegetables', value: 'Potato (White)', en: 'Potato (White)', ne: 'आलु (सेतो)' },
    { category: 'vegetables', value: 'Onion (Dry)', en: 'Onion (Dry)', ne: 'प्याज (सुकेको)' },
    { category: 'vegetables', value: 'Cauliflower', en: 'Cauliflower', ne: 'काउली' },
    { category: 'vegetables', value: 'Cabbage', en: 'Cabbage', ne: 'बन्दाकोबी' },
    { category: 'vegetables', value: 'Carrot', en: 'Carrot', ne: 'गाजर' },
    { category: 'vegetables', value: 'Radish', en: 'Radish', ne: 'मूला' },
    { category: 'vegetables', value: 'Brinjal (Eggplant)', en: 'Brinjal (Eggplant)', ne: 'भन्टा' },
    { category: 'vegetables', value: 'Bitter Gourd', en: 'Bitter Gourd', ne: 'तिते करेला' },
    { category: 'vegetables', value: 'Bottle Gourd', en: 'Bottle Gourd', ne: 'लौका' },
    { category: 'vegetables', value: 'Sponge Gourd', en: 'Sponge Gourd', ne: 'घिरौला' },
    { category: 'vegetables', value: 'Pumpkin', en: 'Pumpkin', ne: 'फर्सी' },
    { category: 'vegetables', value: 'Okra (Lady Finger)', en: 'Okra (Lady Finger)', ne: 'भिण्डी' },
    { category: 'vegetables', value: 'Green Peas', en: 'Green Peas', ne: 'मटरकोशा' },
    { category: 'vegetables', value: 'French Beans', en: 'French Beans', ne: 'सिमी' },
    { category: 'vegetables', value: 'Cowpea', en: 'Cowpea', ne: 'बोडी' },
    { category: 'vegetables', value: 'Cucumber', en: 'Cucumber', ne: 'काँक्रो' },
    { category: 'vegetables', value: 'Chayote (Iskus)', en: 'Chayote (Iskus)', ne: 'इस्कुस' },
    { category: 'vegetables', value: 'Broccoli', en: 'Broccoli', ne: 'ब्रोकाउली' },
    { category: 'vegetables', value: 'Spinach', en: 'Spinach', ne: 'पालुङ्गो साग' },
    { category: 'vegetables', value: 'Broad Leaf Mustard', en: 'Broad Leaf Mustard', ne: 'रायो साग' },
    { category: 'vegetables', value: 'Mushroom (Button/Kanya)', en: 'Mushroom (Button/Kanya)', ne: 'च्याउ' },
    { category: 'vegetables', value: 'Capsicum', en: 'Capsicum', ne: 'भेडे खुर्सानी' },

    // Fruits (फलफूल)
    { category: 'fruits', value: 'Apple (Jumla/Mustang)', en: 'Apple (Jumla/Mustang)', ne: 'स्याउ (जुम्ला/मुस्ताङ)' },
    { category: 'fruits', value: 'Orange (Nepali)', en: 'Orange (Nepali)', ne: 'सुन्तला (नेपाली)' },
    { category: 'fruits', value: 'Banana', en: 'Banana', ne: 'केरा' },
    { category: 'fruits', value: 'Mango', en: 'Mango', ne: 'आँप' },
    { category: 'fruits', value: 'Papaya', en: 'Papaya', ne: 'मेवा' },
    { category: 'fruits', value: 'Kiwi', en: 'Kiwi', ne: 'किवी' },
    { category: 'fruits', value: 'Avocado', en: 'Avocado', ne: 'एभोकाडो' },
    { category: 'fruits', value: 'Pomegranate', en: 'Pomegranate', ne: 'अनार' },
    { category: 'fruits', value: 'Lime', en: 'Lime', ne: 'कागती' },

    // Spices & Herbs (मसला)
    { category: 'spices', value: 'Ginger', en: 'Ginger', ne: 'अदुवा' },
    { category: 'spices', value: 'Garlic', en: 'Garlic', ne: 'लसुन' },
    { category: 'spices', value: 'Green Chilli', en: 'Green Chilli', ne: 'हरियो खुर्सानी' },
    { category: 'spices', value: 'Akbare Chilli', en: 'Akbare Chilli', ne: 'अकबरे खुर्सानी' },
    { category: 'spices', value: 'Cardamom (Alaichi)', en: 'Cardamom (Alaichi)', ne: 'अलैंची' },
    { category: 'spices', value: 'Turmeric', en: 'Turmeric', ne: 'बेसार' },
    { category: 'spices', value: 'Coriander', en: 'Coriander', ne: 'धनियाँ' },
  ];

  const LEGACY_CROP_NE = {
    Tomato: 'गोलभेडा',
    Potato: 'आलु',
    Onion: 'प्याज',
    'Lentils (Pulses)': 'दाल (दलहन)',
  };

  const CROP_CATEGORY_FALLBACKS = {
    grains:
      'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=800&q=80',
    vegetables:
      'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
    fruits:
      'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80',
    spices:
      'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
  };

  const CROP_IMAGES = {
    // Grains & Pulses
    'Paddy (Rice)':
      'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=800&q=80',
    Wheat:
      'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
    Maize:
      'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80',
    Millet:
      'https://commons.wikimedia.org/wiki/Special:FilePath/Finger_millet_3_11-21-02.jpg?width=640',
    'Lentils (Musuro)':
      'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?auto=format&fit=crop&w=800&q=80',
    'Lentils (Pulses)':
      'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?auto=format&fit=crop&w=800&q=80',
    'Black Gram (Maas)':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Black_gram.jpg?width=640',
    Soybean:
      'https://commons.wikimedia.org/wiki/Special:FilePath/Soybeans.jpg?width=640',
    'Mustard Seed':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Mustard.png?width=640',

    // Vegetables
    Tomato:
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
    'Tomato (Local)':
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
    'Tomato (Tunnel)':
      'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=800&q=80',
    Potato:
      'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80',
    'Potato (Red)':
      'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80',
    'Potato (White)':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Patates.jpg?width=640',
    Onion:
      'https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=800&q=80',
    'Onion (Dry)':
      'https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=800&q=80',
    Cauliflower:
      'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?auto=format&fit=crop&w=800&q=80',
    Cabbage:
      'https://images.unsplash.com/photo-1594282486552-05b4d80fbb9f?auto=format&fit=crop&w=800&q=80',
    Carrot:
      'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80',
    Radish:
      'https://commons.wikimedia.org/wiki/Special:FilePath/Radish_3371103037_4ab07db0bf_o.jpg?width=640',
    'Brinjal (Eggplant)':
      'https://images.unsplash.com/photo-1615484477778-ca3b77940c25?auto=format&fit=crop&w=800&q=80',
    'Bitter Gourd':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Momordica_charantia_charantia_-_amantedarmanin_-_133139850.jpeg?width=640',
    'Bottle Gourd':
      'https://upload.wikimedia.org/wikipedia/commons/a/a2/Courge_encore_verte.jpg',
    'Sponge Gourd':
      'https://upload.wikimedia.org/wikipedia/commons/7/7d/Luffa_aegyptica.jpg',
    Pumpkin:
      'https://images.unsplash.com/photo-1570586437263-ab629fccc818?auto=format&fit=crop&w=800&q=80',
    'Okra (Lady Finger)':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Hong_Kong_Okra_Aug_25_2012.JPG?width=640',
    'Green Peas':
      'https://images.unsplash.com/photo-1587735243615-c03f25aaff15?auto=format&fit=crop&w=800&q=80',
    'French Beans':
      'https://images.unsplash.com/photo-1567375698348-5d9d5ae99de0?auto=format&fit=crop&w=800&q=80',
    Cowpea:
      'https://commons.wikimedia.org/wiki/Special:FilePath/Black-eyed_peas_close_up.jpg?width=640',
    Cucumber:
      'https://images.unsplash.com/photo-1604977042946-1eecc30f269e?auto=format&fit=crop&w=800&q=80',
    'Chayote (Iskus)':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Chayote_BNC.jpg?width=640',
    Broccoli:
      'https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?auto=format&fit=crop&w=800&q=80',
    Spinach:
      'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80',
    'Broad Leaf Mustard':
      'https://upload.wikimedia.org/wikipedia/commons/4/42/Brassica_juncea_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-168.jpg',
    'Mushroom (Button/Kanya)':
      'https://upload.wikimedia.org/wikipedia/commons/0/01/ChampignonMushroom.jpg',
    Capsicum:
      'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=800&q=80',

    // Fruits
    'Apple (Jumla/Mustang)':
      'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=80',
    'Orange (Nepali)':
      'https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=800&q=80',
    Banana:
      'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80',
    Mango:
      'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=800&q=80',
    Papaya:
      'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?auto=format&fit=crop&w=800&q=80',
    Kiwi:
      'https://images.unsplash.com/photo-1585059895524-72359e06133a?auto=format&fit=crop&w=800&q=80',
    Avocado:
      'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=800&q=80',
    Pomegranate:
      'https://images.unsplash.com/photo-1615485925600-97237c4fc1ec?auto=format&fit=crop&w=800&q=80',
    Lime:
      'https://images.unsplash.com/photo-1590502593747-42a996133562?auto=format&fit=crop&w=800&q=80',

    // Spices & Herbs
    Ginger:
      'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=800&q=80',
    Garlic:
      'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=800&q=80',
    'Green Chilli':
      'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=800&q=80',
    'Akbare Chilli':
      'https://commons.wikimedia.org/wiki/Special:FilePath/Habanero_closeup_edit2.jpg?width=640',
    'Cardamom (Alaichi)':
      'https://commons.wikimedia.org/wiki/Special:FilePath/BlackCardamom.jpg?width=640',
    Turmeric:
      'https://images.unsplash.com/photo-1615485500834-bc10199bc727?auto=format&fit=crop&w=800&q=80',
    Coriander:
      'https://upload.wikimedia.org/wikipedia/commons/1/13/Coriandrum_sativum_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-193.jpg',
  };

  function getCategoryFallback(cropName) {
    const clean = String(cropName || '').toLowerCase();
    const catItem = CROP_CATALOG.find(
      (c) => c.value.toLowerCase() === clean || clean.indexOf(c.value.split(' ')[0].toLowerCase()) !== -1
    );
    if (catItem && CROP_CATEGORY_FALLBACKS[catItem.category]) {
      return CROP_CATEGORY_FALLBACKS[catItem.category];
    }
    if (clean.indexOf('chilli') !== -1 || clean.indexOf('chilly') !== -1 || clean.indexOf('garlic') !== -1 || clean.indexOf('ginger') !== -1) {
      return CROP_CATEGORY_FALLBACKS.spices;
    }
    if (clean.indexOf('tomato') !== -1 || clean.indexOf('potato') !== -1 || clean.indexOf('cauli') !== -1 || clean.indexOf('onion') !== -1 || clean.indexOf('cabbage') !== -1) {
      return CROP_CATEGORY_FALLBACKS.vegetables;
    }
    return CROP_CATEGORY_FALLBACKS.grains;
  }

  function getCropImage(cropName, uploadedImage) {
    if (uploadedImage && typeof uploadedImage === 'string' && uploadedImage.trim()) {
      return uploadedImage.trim();
    }
    const raw = String(cropName || '').trim();
    if (!raw) return CROP_CATEGORY_FALLBACKS.grains;
    if (CROP_IMAGES[raw]) return CROP_IMAGES[raw];

    const lower = raw.toLowerCase();
    const entries = Object.entries(CROP_IMAGES);
    for (let i = 0; i < entries.length; i++) {
      if (entries[i][0].toLowerCase() === lower) return entries[i][1];
    }

    // Partial / Kalimati commodity name matching (e.g. "Cauli Local", "Chilly Green", "Potato White")
    const aliasRules = [
      ['cauli', 'Cauliflower'],
      ['chilly', 'Green Chilli'],
      ['chilli', 'Green Chilli'],
      ['tunnel', 'Tomato (Tunnel)'],
      ['tomato', 'Tomato (Local)'],
      ['potato red', 'Potato (Red)'],
      ['potato white', 'Potato (White)'],
      ['potato', 'Potato (Red)'],
      ['peas', 'Green Peas'],
      ['bean', 'French Beans'],
      ['mustard green', 'Broad Leaf Mustard'],
      ['mustard', 'Mustard Seed'],
      ['paddy', 'Paddy (Rice)'],
      ['rice', 'Paddy (Rice)'],
      ['lentil', 'Lentils (Musuro)'],
    ];
    for (let i = 0; i < aliasRules.length; i++) {
      if (lower.indexOf(aliasRules[i][0]) !== -1 && CROP_IMAGES[aliasRules[i][1]]) {
        return CROP_IMAGES[aliasRules[i][1]];
      }
    }

    for (let i = 0; i < entries.length; i++) {
      const baseWord = entries[i][0].split('(')[0].trim().toLowerCase();
      if (baseWord && lower.indexOf(baseWord) !== -1) {
        return entries[i][1];
      }
    }

    return getCategoryFallback(raw);
  }

  function compressLotImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const maxWidth = 640;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
        URL.revokeObjectURL(url);
        resolve(dataUrl);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Could not load selected image.'));
      };
      img.src = url;
    });
  }

  function getCropDisplayName(cropValue, lang = state.lang) {
    const item = CROP_CATALOG.find((c) => c.value === cropValue);
    if (item) return lang === 'ne' ? item.ne : item.en;
    if (lang === 'ne' && LEGACY_CROP_NE[cropValue]) return LEGACY_CROP_NE[cropValue];
    return cropValue;
  }

  function populateCropDropdowns(lang = state.lang) {
    const isNe = lang === 'ne';
    const dropdownConfigs = [
      { id: 'filterCrop', includeAll: true, fallback: 'ALL' },
      { id: 'valCrop', includeAll: false, fallback: 'Tomato (Local)' },
      { id: 'aiCropSelect', includeAll: false, fallback: 'Paddy (Rice)' },
      { id: 'postCrop', includeAll: false, fallback: 'Paddy (Rice)' },
    ];

    const grouped = { grains: [], vegetables: [], fruits: [], spices: [] };
    CROP_CATALOG.forEach((item) => {
      if (grouped[item.category]) grouped[item.category].push(item);
    });

    dropdownConfigs.forEach(({ id, includeAll, fallback }) => {
      const selectEl = document.getElementById(id);
      if (!selectEl) return;

      const prevValue = selectEl.value;
      selectEl.innerHTML = '';

      if (includeAll) {
        const allOpt = document.createElement('option');
        allOpt.value = 'ALL';
        allOpt.textContent = isNe ? 'सबै बालीहरू' : 'All Crops';
        selectEl.appendChild(allOpt);
      }

      ['grains', 'vegetables', 'fruits', 'spices'].forEach((catKey) => {
        const items = grouped[catKey];
        if (!items || !items.length) return;
        const groupEl = document.createElement('optgroup');
        groupEl.label = CROP_CATEGORY_LABELS[catKey][isNe ? 'ne' : 'en'];

        items.forEach((item) => {
          const opt = document.createElement('option');
          opt.value = item.value;
          opt.textContent = isNe ? item.ne : item.en;
          groupEl.appendChild(opt);
        });
        selectEl.appendChild(groupEl);
      });

      const validValues = new Set(Array.from(selectEl.options).map((o) => o.value));
      if (prevValue && validValues.has(prevValue)) {
        selectEl.value = prevValue;
      } else if (validValues.has(fallback)) {
        selectEl.value = fallback;
      }
    });
  }

  // Realistic fallback dataset for static/Live Server (:5500) usage
  const FALLBACK_LISTINGS = [
    {
      id: 101,
      farmer_id: 1,
      farmer_name: 'Ram Bahadur Adhikari',
      organization_name: 'Chitwan Pragatishil Krishi Sahakari',
      verified: true,
      crop_name: 'Paddy (Rice)',
      variety: 'Mansuli Grade-A',
      quantity_kg: 4500,
      asking_price_npr: 44.5,
      harvest_date: '2026-12-12',
      quality_grade: 'Grade A',
      district: 'Chitwan',
      status: 'active',
    },
    {
      id: 102,
      farmer_id: 1,
      farmer_name: 'Ram Bahadur Adhikari',
      organization_name: 'Chitwan Pragatishil Krishi Sahakari',
      verified: true,
      crop_name: 'Lentils (Pulses)',
      variety: 'Shital Masuro',
      quantity_kg: 1800,
      asking_price_npr: 136.0,
      harvest_date: '2026-12-11',
      quality_grade: 'Export',
      district: 'Chitwan',
      status: 'active',
    },
    {
      id: 103,
      farmer_id: 3,
      farmer_name: 'Maya Tamang',
      organization_name: 'Panchkhal Organic Vegetable Co-op',
      verified: true,
      crop_name: 'Tomato',
      variety: 'Srijana Hybrid',
      quantity_kg: 2200,
      asking_price_npr: 68.0,
      harvest_date: '2026-12-13',
      quality_grade: 'Grade A',
      district: 'Kavre',
      status: 'active',
    },
    {
      id: 104,
      farmer_id: 2,
      farmer_name: 'Kiran Rajbanshi',
      organization_name: 'Jhapa Kankai Grain Producers',
      verified: true,
      crop_name: 'Paddy (Rice)',
      variety: 'Ranjit Coarse',
      quantity_kg: 8000,
      asking_price_npr: 39.5,
      harvest_date: '2026-12-10',
      quality_grade: 'Standard',
      district: 'Jhapa',
      status: 'active',
    },
    {
      id: 105,
      farmer_id: 3,
      farmer_name: 'Maya Tamang',
      organization_name: 'Panchkhal Organic Vegetable Co-op',
      verified: true,
      crop_name: 'Potato',
      variety: 'Cardinal Red',
      quantity_kg: 5000,
      asking_price_npr: 47.0,
      harvest_date: '2026-12-12',
      quality_grade: 'Grade A',
      district: 'Kavre',
      status: 'active',
    },
    {
      id: 106,
      farmer_id: 2,
      farmer_name: 'Kiran Rajbanshi',
      organization_name: 'Jhapa Kankai Grain Producers',
      verified: true,
      crop_name: 'Wheat',
      variety: 'Gautam Milling',
      quantity_kg: 6200,
      asking_price_npr: 41.0,
      harvest_date: '2026-12-09',
      quality_grade: 'Grade A',
      district: 'Jhapa',
      status: 'active',
    },
  ];

  const FALLBACK_MARKET_BASE = {
    'Paddy (Rice)': { modal: 43, bestHub: 'Biratnagar' },
    Wheat: { modal: 41, bestHub: 'Jhapa' },
    Maize: { modal: 37, bestHub: 'Chitwan' },
    Millet: { modal: 58, bestHub: 'Pokhara' },
    'Lentils (Musuro)': { modal: 136, bestHub: 'Kalimati' },
    'Lentils (Pulses)': { modal: 136, bestHub: 'Kalimati' },
    'Black Gram (Maas)': { modal: 165, bestHub: 'Kalimati' },
    Soybean: { modal: 112, bestHub: 'Chitwan' },
    'Mustard Seed': { modal: 128, bestHub: 'Biratnagar' },
    Tomato: { modal: 65, bestHub: 'Kalimati' },
    'Tomato (Local)': { modal: 65, bestHub: 'Kalimati' },
    'Tomato (Tunnel)': { modal: 52, bestHub: 'Kalimati' },
    Potato: { modal: 43, bestHub: 'Kalimati' },
    'Potato (Red)': { modal: 46, bestHub: 'Kalimati' },
    'Potato (White)': { modal: 38, bestHub: 'Pokhara' },
    'Onion (Dry)': { modal: 62, bestHub: 'Kalimati' },
    Cauliflower: { modal: 48, bestHub: 'Kalimati' },
    Cabbage: { modal: 25, bestHub: 'Kalimati' },
    Carrot: { modal: 72, bestHub: 'Kalimati' },
    Radish: { modal: 32, bestHub: 'Chitwan' },
    'Brinjal (Eggplant)': { modal: 55, bestHub: 'Kalimati' },
    'Bitter Gourd': { modal: 78, bestHub: 'Kalimati' },
    'Bottle Gourd': { modal: 46, bestHub: 'Chitwan' },
    'Sponge Gourd': { modal: 64, bestHub: 'Kalimati' },
    Pumpkin: { modal: 42, bestHub: 'Pokhara' },
    'Okra (Lady Finger)': { modal: 84, bestHub: 'Kalimati' },
    'Green Peas': { modal: 95, bestHub: 'Kalimati' },
    'French Beans': { modal: 88, bestHub: 'Kalimati' },
    Cowpea: { modal: 82, bestHub: 'Chitwan' },
    Cucumber: { modal: 54, bestHub: 'Kalimati' },
    'Chayote (Iskus)': { modal: 28, bestHub: 'Kalimati' },
    Broccoli: { modal: 90, bestHub: 'Kalimati' },
    Spinach: { modal: 65, bestHub: 'Kalimati' },
    'Broad Leaf Mustard': { modal: 58, bestHub: 'Kalimati' },
    'Mushroom (Button/Kanya)': { modal: 240, bestHub: 'Kalimati' },
    Capsicum: { modal: 105, bestHub: 'Kalimati' },
    'Apple (Jumla/Mustang)': { modal: 195, bestHub: 'Pokhara' },
    'Orange (Nepali)': { modal: 115, bestHub: 'Pokhara' },
    Banana: { modal: 85, bestHub: 'Chitwan' },
    Mango: { modal: 110, bestHub: 'Biratnagar' },
    Papaya: { modal: 70, bestHub: 'Chitwan' },
    Kiwi: { modal: 260, bestHub: 'Kalimati' },
    Avocado: { modal: 290, bestHub: 'Kalimati' },
    Pomegranate: { modal: 210, bestHub: 'Kalimati' },
    Lime: { modal: 155, bestHub: 'Kalimati' },
    Ginger: { modal: 140, bestHub: 'Kalimati' },
    Garlic: { modal: 185, bestHub: 'Kalimati' },
    'Green Chilli': { modal: 110, bestHub: 'Kalimati' },
    'Akbare Chilli': { modal: 320, bestHub: 'Kalimati' },
    'Cardamom (Alaichi)': { modal: 1650, bestHub: 'Biratnagar' },
    Turmeric: { modal: 175, bestHub: 'Chitwan' },
    Coriander: { modal: 120, bestHub: 'Kalimati' },
  };

  const FALLBACK_KALIMATI_LIVE = [
    { commodity: 'Tomato Big(Indian)', unit: 'KG', min_npr: 60, max_npr: 70, avg_npr: 65 },
    { commodity: 'Tomato Small(Tunnel)', unit: 'KG', min_npr: 28, max_npr: 45, avg_npr: 36.5 },
    { commodity: 'Potato Red(Long)', unit: 'KG', min_npr: 40, max_npr: 45, avg_npr: 42.5 },
    { commodity: 'Cauli Local', unit: 'KG', min_npr: 40, max_npr: 50, avg_npr: 45 },
    { commodity: 'Cabbage(Local)', unit: 'KG', min_npr: 15, max_npr: 25, avg_npr: 20 },
    { commodity: 'Onion Dry (Indian)', unit: 'KG', min_npr: 58, max_npr: 62, avg_npr: 60 },
  ];

  const FALLBACK_LOGISTICS = {
    Chitwan: {
      temp_c: 31,
      status: 'green',
      verdict_en: 'Clear 3-Dry-Day Window — Safe for field harvest and natural drying.',
      verdict_ne: '३ सुक्खा दिनको सुरक्षित समय — आजै बाली काट्न उपयुक्त छ।',
      days: [
        { day: 'Day 1', temp_c: 31, rain_pct: 10, dry: true },
        { day: 'Day 2', temp_c: 32, rain_pct: 5, dry: true },
        { day: 'Day 3', temp_c: 30, rain_pct: 15, dry: true },
      ],
      slot: { id: 'MS-01', facility: 'Bharatpur Cooperative Mill', day: 'Thursday', window: '09:00 AM - 12:00 PM', capacity_mt: 18, remaining_mt: 6.5 },
    },
    Kavre: {
      temp_c: 24,
      status: 'amber',
      verdict_en: 'Wait 2 Days — Early dampness clears by Day 3 for safe sun drying.',
      verdict_ne: '२ दिन पर्खनुहोस् — तेस्रो दिनदेखि लगातार घाम लाग्नेछ।',
      days: [
        { day: 'Day 1', temp_c: 24, rain_pct: 55, dry: false },
        { day: 'Day 2', temp_c: 25, rain_pct: 40, dry: false },
        { day: 'Day 3', temp_c: 28, rain_pct: 10, dry: true },
      ],
      slot: { id: 'MS-04', facility: 'Panchkhal Agro Cold & Mill', day: 'Saturday', window: '10:00 AM - 02:00 PM', capacity_mt: 15, remaining_mt: 10.5 },
    },
    Jhapa: {
      temp_c: 34,
      status: 'red',
      verdict_en: 'Rain Alert — Harvest promptly and route to cooperative mechanical dryer.',
      verdict_ne: 'वर्षा चेतावनी — छिटो काटेर सहकारी ड्रायरमा सुकाउनुहोस्।',
      days: [
        { day: 'Day 1', temp_c: 29, rain_pct: 40, dry: false },
        { day: 'Day 2', temp_c: 26, rain_pct: 80, dry: false },
        { day: 'Day 3', temp_c: 25, rain_pct: 85, dry: false },
      ],
      slot: { id: 'MS-03', facility: 'Kankai Grain Mill & Dryer', day: 'Thursday', window: '01:00 PM - 05:00 PM', capacity_mt: 22, remaining_mt: 8.0 },
    },
    Morang: {
      temp_c: 32,
      status: 'amber',
      verdict_en: 'Wait 1 Day — Morning mist clears tomorrow for 3 consecutive dry days.',
      verdict_ne: '१ दिन पर्खनुहोस् — भोलिदेखि ३ दिन सुक्खा मौसम छ।',
      days: [
        { day: 'Day 1', temp_c: 26, rain_pct: 40, dry: false },
        { day: 'Day 2', temp_c: 31, rain_pct: 10, dry: true },
        { day: 'Day 3', temp_c: 32, rain_pct: 10, dry: true },
      ],
      slot: { id: 'MS-05', facility: 'Biratnagar Regional Processing', day: 'Friday', window: '08:00 AM - 12:00 PM', capacity_mt: 24, remaining_mt: 15.0 },
    },
    Kaski: {
      temp_c: 25,
      status: 'green',
      verdict_en: 'Clear 3-Dry-Day Window — Ideal drying conditions in Pokhara Valley.',
      verdict_ne: '३ सुक्खा दिनको सुरक्षित समय — बाली सुकाउन उत्तम मौसम।',
      days: [
        { day: 'Day 1', temp_c: 26, rain_pct: 10, dry: true },
        { day: 'Day 2', temp_c: 27, rain_pct: 10, dry: true },
        { day: 'Day 3', temp_c: 26, rain_pct: 15, dry: true },
      ],
      slot: { id: 'MS-02', facility: 'Pokhara Agro Co-op Mill', day: 'Friday', window: '09:00 AM - 12:00 PM', capacity_mt: 18, remaining_mt: 12.0 },
    },
  };

  // [GROUP 2: APPLICATION STATE & NETWORK/FORMATTING UTILITIES]
  // Contribution: Holds active UI/session state and provides authenticated API requests, toast feedback, and NPR formatting.
  const state = {
    lang: 'en',
    theme: localStorage.getItem(THEME_KEY) || 'light',
    marketType: 'wholesale',
    activeView: 'marketplace',
    token: localStorage.getItem(TOKEN_KEY) || null,
    user: null,
    listings: FALLBACK_LISTINGS.map((x) => ({ ...x })),
    myListings: [],
    offers: [
      {
        id: 501,
        listing_id: 101,
        crop_name: 'Paddy (Rice)',
        buyer_org: 'Kalimati Agro Exports Pvt. Ltd.',
        farmer_org: 'Chitwan Pragatishil Krishi Sahakari',
        quantity_kg: 4500,
        offered_price_npr: 43.5,
        status: 'pending',
      },
    ],
    mobilenetModel: null,
    lastFeatures: null,
    priceChart: null,
    activeTimingSlotId: 'MS-01',
    postFormOpen: false,
    pendingLotImageData: null,
  };

  // ==================== HELPERS ====================

  async function apiFetch(url, options = {}) {
    const headers = Object.assign({}, options.headers || {});
    if (state.token && !state.token.startsWith('local-jwt-')) {
      headers.Authorization = 'Bearer ' + state.token;
    }
    if (options.body) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.detail || 'API error ' + res.status);
      err.status = res.status;
      err.hasFastApiJson = Boolean(data && typeof data.detail !== 'undefined');
      throw err;
    }
    return data;
  }

  function showToast(msg) {
    const el = document.getElementById('toastBanner');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.add('hidden'), 3800);
  }

  function formatNPR(n) {
    return 'NPR ' + Math.round(Number(n) || 0).toLocaleString('en-US');
  }

  // [GROUP 3: THEME (LIGHT/DARK) & BILINGUAL (EN/NE) CONTROLLER]
  // Contribution: Persists Light/Dark appearance, updates Chart.js colors, and switches all UI labels between English and Nepali.

  function applyTheme() {
    const isDark = state.theme === 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem(THEME_KEY, state.theme);

    const sunIcon = document.getElementById('themeIconSun');
    const moonIcon = document.getElementById('themeIconMoon');
    const label = document.getElementById('themeToggleText');

    if (sunIcon && moonIcon && label) {
      sunIcon.classList.toggle('hidden', !isDark);
      moonIcon.classList.toggle('hidden', isDark);
      if (state.lang === 'ne') {
        label.textContent = isDark ? 'उज्यालो' : 'अँध्यारो';
      } else {
        label.textContent = isDark ? 'Light' : 'Dark';
      }
    }

    if (state.priceChart) {
      const tickColor = isDark ? '#94a3b8' : '#475569';
      const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 41, 66, 0.08)';
      state.priceChart.options.scales.x.ticks.color = tickColor;
      state.priceChart.options.scales.y.ticks.color = tickColor;
      state.priceChart.options.scales.x.grid.color = gridColor;
      state.priceChart.options.scales.y.grid.color = gridColor;
      state.priceChart.options.plugins.legend.labels.color = isDark ? '#f1f5f9' : '#0f2942';
      state.priceChart.update();
    }
  }

  function applyLanguage() {
    const isNe = state.lang === 'ne';
    document.getElementById('langEnBtn').classList.toggle('active', !isNe);
    document.getElementById('langNeBtn').classList.toggle('active', isNe);

    document.querySelectorAll('[data-en][data-ne]').forEach((el) => {
      el.textContent = el.getAttribute(isNe ? 'data-ne' : 'data-en');
    });

    const filterDistAll = document.querySelector('#filterDistrict option[value="ALL"]');
    if (filterDistAll) {
      filterDistAll.textContent = isNe ? 'सबै जिल्ला' : 'All Districts';
    }

    populateCropDropdowns(state.lang);
    applyTheme();
    renderAuthHeader();
    renderRoleActionPanel();
    renderHarvestCards();
  }

  // ==================== AUTHENTICATION & FALLBACK ====================

  // [GROUP 4: AUTHENTICATION & SESSION MANAGEMENT]
  // Contribution: Manages JWT session persistence, credential sign-in/registration, and navbar Log Out controls.

  function selectAuthRole(role) {
    const cleanRole = role === 'buyer' ? 'buyer' : 'farmer';
    document.getElementById('regRole').value = cleanRole;

    document.querySelectorAll('#authRoleCards .role-choice-card').forEach((card) => {
      card.classList.toggle('active', card.getAttribute('data-auth-role') === cleanRole);
    });

    const isBuyer = cleanRole === 'buyer';
    document.getElementById('loginSubmitBtn').textContent = isBuyer
      ? 'Sign In as Buyer'
      : 'Sign In as Seller';
    document.getElementById('registerSubmitBtn').textContent = isBuyer
      ? 'Create Buyer Account'
      : 'Create Seller Account';
  }

  function showAuthError(msg) {
    const box = document.getElementById('authErrorBox');
    if (!box) return;
    box.textContent = msg;
    box.classList.remove('hidden');
  }

  function clearAuthError() {
    const box = document.getElementById('authErrorBox');
    if (!box) return;
    box.textContent = '';
    box.classList.add('hidden');
  }

  function isStaticServerMissingApi(err) {
    if (!err) return false;
    if (err.hasFastApiJson) return false;
    return !err.status || err.status === 404 || err.status === 405;
  }

  function getLocalAccounts() {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
    } catch (_e) {
      return [];
    }
  }

  function registerLocalAccount(payload) {
    const accounts = getLocalAccounts();
    const emailClean = payload.email.trim().toLowerCase();
    if (accounts.some((u) => u.email === emailClean)) {
      throw new Error('Email is already registered.');
    }
    const newUser = {
      id: Date.now(),
      full_name: payload.full_name.trim(),
      organization_name:
        (payload.organization_name || '').trim() ||
        payload.full_name.trim() + ' (' + payload.role + ')',
      email: emailClean,
      password: payload.password,
      role: payload.role,
      district: payload.district,
      phone: (payload.phone || '').trim() || '+977-9800000000',
    };
    accounts.push(newUser);
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(accounts));
    const { password: _pw, ...safeUser } = newUser;
    return { access_token: 'local-jwt-' + newUser.id, user: safeUser };
  }

  function loginLocalAccount(email, password) {
    const accounts = getLocalAccounts();
    const emailClean = email.trim().toLowerCase();
    const match = accounts.find((u) => u.email === emailClean && u.password === password);
    if (!match) {
      throw new Error('Invalid email or password. Please register an account first.');
    }
    const { password: _pw, ...safeUser } = match;
    return { access_token: 'local-jwt-' + match.id, user: safeUser };
  }

  function openAuthModal(defaultTab = 'login', defaultRole = 'farmer') {
    closeMobileMenu();
    const modal = document.getElementById('authModal');
    modal.classList.remove('hidden');
    clearAuthError();

    const isReg = defaultTab === 'register';
    document.getElementById('tabSignIn').classList.toggle('active', !isReg);
    document.getElementById('tabRegister').classList.toggle('active', isReg);
    document.getElementById('loginForm').classList.toggle('hidden', isReg);
    document.getElementById('registerForm').classList.toggle('hidden', !isReg);

    selectAuthRole(defaultRole || 'farmer');
  }

  function renderAuthHeader() {
    const slot = document.getElementById('authSlot');
    const isNe = state.lang === 'ne';

    if (!state.user) {
      slot.innerHTML =
        '<div class="auth-nav-btns">' +
          '<button type="button" id="openSellerAuthBtn" class="btn btn-outline btn-sm">' +
            '<svg class="nav-auth-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>' +
              '<polyline points="9 22 9 12 15 12 15 22"></polyline>' +
            '</svg>' +
            '<span>' + (isNe ? 'विक्रेता लगइन' : 'Seller Login') + '</span>' +
          '</button>' +
          '<button type="button" id="openBuyerAuthBtn" class="btn btn-emerald btn-sm">' +
            '<svg class="nav-auth-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>' +
              '<path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>' +
            '</svg>' +
            '<span>' + (isNe ? 'खरिदकर्ता लगइन' : 'Buyer Login') + '</span>' +
          '</button>' +
        '</div>';

      document.getElementById('openSellerAuthBtn').addEventListener('click', () => {
        openAuthModal('login', 'farmer');
      });
      document.getElementById('openBuyerAuthBtn').addEventListener('click', () => {
        openAuthModal('login', 'buyer');
      });
      return;
    }

    const isSeller = state.user.role === 'farmer';
    const roleLabel = isSeller ? (isNe ? 'विक्रेता' : 'Seller') : (isNe ? 'खरिदकर्ता' : 'Buyer');
    const roleClass = isSeller ? 'role-badge-seller' : 'role-badge-buyer';

    slot.innerHTML =
      '<div class="account-badge">' +
        '<span class="role-badge-pill ' + roleClass + '">' + roleLabel + '</span>' +
        '<strong>' + state.user.full_name + '</strong>' +
        '<button type="button" id="signOutBtn" class="btn btn-sm btn-outline">' +
          (isNe ? 'लग आउट' : 'Log Out') +
        '</button>' +
      '</div>';

    document.getElementById('signOutBtn').addEventListener('click', () => {
      state.token = null;
      state.user = null;
      state.myListings = [];
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      renderAuthHeader();
      renderRoleActionPanel();
      renderHarvestCards();
      showToast('Logged out.');
    });
  }

  function setSignedInSession(token, user) {
    state.token = token;
    state.user = user;
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    document.getElementById('authModal').classList.add('hidden');
    renderAuthHeader();
    renderRoleActionPanel();
    loadListings();
    loadMyListings();
    loadOffers();
  }

  async function restoreSession() {
    if (!state.token) {
      localStorage.removeItem(USER_KEY);
      state.user = null;
      return;
    }
    if (state.token.startsWith('local-jwt-')) {
      try {
        const saved = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
        if (saved && saved.email && saved.role) {
          state.user = saved;
          return;
        }
      } catch (_e) {
        // fall through and clear
      }
      state.token = null;
      state.user = null;
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      return;
    }
    try {
      const data = await apiFetch('/api/auth/me');
      state.user = data.user;
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    } catch (_err) {
      state.token = null;
      state.user = null;
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }

  // [GROUP 5: MARKETPLACE EXCHANGE & B2B OFFER WORKFLOW]
  // Contribution: Renders the 3-column harvest cards, crop/district filters, farmer lot posting, and buyer offer actions.

  function renderRoleActionPanel() {
    const panel = document.getElementById('roleActionPanel');
    if (!state.user) {
      panel.classList.add('hidden');
      panel.innerHTML = '';
      return;
    }

    panel.classList.remove('hidden');

    const isNe = state.lang === 'ne';

    if (state.user.role === 'farmer') {
      const prevPostCropEl = document.getElementById('postCrop');
      const prevPostCropVal = prevPostCropEl ? prevPostCropEl.value : 'Paddy (Rice)';

      const myLotsHtml = state.myListings.length
        ? state.myListings
            .map((lot) => {
              const cropLabel = getCropDisplayName(lot.crop_name);
              const statusKey = (lot.status || 'active').toLowerCase();
              const pillClass =
                statusKey === 'active'
                  ? 'pill-green'
                  : statusKey === 'sold'
                  ? 'pill-amber'
                  : 'pill-red';
              const statusLabel =
                statusKey === 'active'
                  ? isNe ? 'सक्रिय' : 'Active'
                  : statusKey === 'sold'
                  ? isNe ? 'बिक्री भयो' : 'Sold'
                  : isNe ? 'रद्द गरियो' : 'Cancelled';
              const cancelBtn =
                statusKey === 'active'
                  ? '<button type="button" class="btn btn-sm btn-danger cancel-lot-btn" data-id="' +
                    lot.id +
                    '">' +
                    (isNe ? 'लट रद्द गर्नुहोस्' : 'Cancel Lot') +
                    '</button>'
                  : '';
              const lotImgSrc = getCropImage(lot.crop_name, lot.image_data);
              const lotFallback = getCategoryFallback(lot.crop_name);
              return (
                '<div class="my-lot-row">' +
                  '<div class="lot-row-left">' +
                    '<img src="' + lotImgSrc + '" alt="' + cropLabel + '" loading="lazy" class="lot-thumb-48" onerror="this.onerror=null;this.src=\'' + lotFallback + '\'" />' +
                    '<div class="lot-row-meta">' +
                      '<strong>' + cropLabel + '</strong>' +
                      '<span>' +
                        Number(lot.quantity_kg).toLocaleString('en-US') +
                        ' kg · NPR ' +
                        Number(lot.asking_price_npr).toFixed(1) +
                        '/kg · ' +
                        lot.district +
                      '</span>' +
                    '</div>' +
                  '</div>' +
                  '<div class="lot-row-actions">' +
                    '<span class="status-pill ' + pillClass + '">' + statusLabel + '</span>' +
                    cancelBtn +
                  '</div>' +
                '</div>'
              );
            })
            .join('')
        : '<p class="muted-text">' + (isNe ? 'तपाईंले अहिलेसम्म कुनै लट प्रकाशित गर्नुभएको छैन।' : 'You have not published any harvest lots yet.') + '</p>';

      const incoming = state.offers.filter((o) => o.status === 'pending');
      const offersHtml = incoming.length
        ? incoming
            .map(
              (o) =>
                '<div class="offer-row">' +
                  '<span><strong>' + getCropDisplayName(o.crop_name) + '</strong> · ' + o.buyer_org + (isNe ? ' ले प्रस्ताव गर्यो ' : ' offered ') + '<strong>NPR ' + o.offered_price_npr + '/kg</strong> (' + o.quantity_kg + ' kg)</span>' +
                  '<div style="display:flex;gap:8px">' +
                    '<button type="button" class="btn btn-sm btn-emerald accept-offer-btn" data-id="' + o.id + '">' + (isNe ? 'स्वीकार गर्नुहोस्' : 'Accept') + '</button>' +
                    '<button type="button" class="btn btn-sm btn-outline reject-offer-btn" data-id="' + o.id + '">' + (isNe ? 'अस्वीकार गर्नुहोस्' : 'Decline') + '</button>' +
                  '</div>' +
                '</div>'
            )
            .join('')
        : '<p class="muted-text">' + (isNe ? 'हाल कुनै पेन्डिङ खरिद प्रस्ताव छैन।' : 'No pending buyer offers right now.') + '</p>';

      panel.innerHTML =
        '<div class="role-panel-head">' +
          '<div>' +
            '<h2>' + (isNe ? 'किसान सहकारी कार्यक्षेत्र — ' : 'Farmer Cooperative Workspace — ') + state.user.organization_name + '</h2>' +
            '<p class="muted-text">' + (isNe ? 'नयाँ बाली लट प्रकाशित गर्नुहोस् वा खरिदकर्ताको प्रस्तावमा जवाफ दिनुहोस्।' : 'Publish a new harvest lot or respond to buyer offers.') + '</p>' +
          '</div>' +
          '<button type="button" id="togglePostFormBtn" class="btn btn-emerald">' + (isNe ? '+ नयाँ बाली लट राख्नुहोस्' : '+ Post New Harvest Lot') + '</button>' +
        '</div>' +
        '<form id="farmerPostForm" class="farmer-post-form' + (state.postFormOpen ? '' : ' hidden') + '">' +
          '<div class="form-field"><label for="postCrop">' + (isNe ? 'बाली' : 'Crop') + '</label>' +
            '<select id="postCrop"></select>' +
          '</div>' +
          '<div class="form-field"><label for="postQty">' + (isNe ? 'परिमाण (के.जी.)' : 'Quantity (kg)') + '</label><input type="number" id="postQty" value="2000" min="100" required /></div>' +
          '<div class="form-field"><label for="postPrice">' + (isNe ? 'मूल्य (रू/के.जी.)' : 'Price (NPR/kg)') + '</label><input type="number" id="postPrice" value="44" step="0.5" min="1" required /></div>' +
          '<div class="form-field form-field-photo">' +
            '<label for="lotImageInput">' + (isNe ? 'बालीको फोटो (ऐच्छिक)' : 'Harvest Photo (Optional)') + '</label>' +
            '<div class="lot-photo-upload-row">' +
              '<input type="file" accept="image/*" id="lotImageInput" />' +
              '<img id="lotImagePreview" class="lot-upload-preview' + (state.pendingLotImageData ? '' : ' hidden') + '" src="' + (state.pendingLotImageData || '') + '" alt="Harvest preview" />' +
            '</div>' +
          '</div>' +
          '<button type="submit" class="btn btn-navy">' + (isNe ? 'लट प्रकाशित गर्नुहोस्' : 'Publish Lot') + '</button>' +
        '</form>' +
        '<div class="my-lots-section">' +
          '<div class="my-lots-head">' +
            '<h3>' + (isNe ? 'मेरा प्रकाशित लटहरू' : 'My Published Lots') + '</h3>' +
            '<span class="muted-text">' + state.myListings.length + (isNe ? ' लट' : ' total') + '</span>' +
          '</div>' +
          '<div class="my-lots-list">' + myLotsHtml + '</div>' +
        '</div>' +
        '<div class="offers-list-compact">' + offersHtml + '</div>';

      populateCropDropdowns(state.lang);
      const newPostCropEl = document.getElementById('postCrop');
      if (newPostCropEl && prevPostCropVal && Array.from(newPostCropEl.options).some((o) => o.value === prevPostCropVal)) {
        newPostCropEl.value = prevPostCropVal;
      }

      document.getElementById('togglePostFormBtn').addEventListener('click', () => {
        const form = document.getElementById('farmerPostForm');
        form.classList.toggle('hidden');
        state.postFormOpen = !form.classList.contains('hidden');
      });

      const lotImageInput = document.getElementById('lotImageInput');
      if (lotImageInput) {
        lotImageInput.addEventListener('change', async (e) => {
          const file = e.target.files && e.target.files[0];
          const previewEl = document.getElementById('lotImagePreview');
          if (!file) {
            state.pendingLotImageData = null;
            if (previewEl) {
              previewEl.src = '';
              previewEl.classList.add('hidden');
            }
            return;
          }
          try {
            const compressed = await compressLotImage(file);
            state.pendingLotImageData = compressed;
            if (previewEl) {
              previewEl.src = compressed;
              previewEl.classList.remove('hidden');
            }
          } catch (_err) {
            showToast(isNe ? 'फोटो पढ्न सकिएन।' : 'Unable to process selected photo.');
          }
        });
      }

      document.getElementById('farmerPostForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const crop = document.getElementById('postCrop').value;
        const qty = Number(document.getElementById('postQty').value);
        const price = Number(document.getElementById('postPrice').value);
        const uploadedImage = state.pendingLotImageData || null;

        try {
          await apiFetch('/api/listings', {
            method: 'POST',
            body: JSON.stringify({
              crop_name: crop,
              variety: 'Grade A Cooperative Lot',
              quantity_kg: qty,
              asking_price_npr: price,
              harvest_date: '2026-12-13',
              quality_grade: 'Grade A',
              district: state.user.district || 'Chitwan',
              image_data: uploadedImage,
            }),
          });
          state.pendingLotImageData = null;
          await Promise.all([loadListings(), loadMyListings()]);
        } catch (_err) {
          FALLBACK_LISTINGS.unshift({
            id: Date.now(),
            farmer_id: state.user.id,
            farmer_name: state.user.full_name,
            organization_name: state.user.organization_name,
            verified: true,
            crop_name: crop,
            variety: 'Grade A Cooperative Lot',
            quantity_kg: qty,
            asking_price_npr: price,
            harvest_date: '2026-12-13',
            quality_grade: 'Grade A',
            district: state.user.district || 'Chitwan',
            image_data: uploadedImage,
            status: 'active',
          });
          state.pendingLotImageData = null;
          await Promise.all([loadListings(), loadMyListings()]);
        }
        showToast(isNe ? 'बाली लट बजारमा प्रकाशित भयो।' : 'Harvest lot published to Marketplace.');
      });

      panel.querySelectorAll('.cancel-lot-btn').forEach((btn) => {
        btn.addEventListener('click', () => cancelMyLot(Number(btn.getAttribute('data-id'))));
      });
      panel.querySelectorAll('.accept-offer-btn').forEach((btn) => {
        btn.addEventListener('click', () => respondOffer(Number(btn.getAttribute('data-id')), 'accept'));
      });
      panel.querySelectorAll('.reject-offer-btn').forEach((btn) => {
        btn.addEventListener('click', () => respondOffer(Number(btn.getAttribute('data-id')), 'reject'));
      });
      return;
    }

    // Buyer Workspace
    panel.innerHTML =
      '<div class="role-panel-head">' +
        '<div>' +
          '<h2>' + (isNe ? 'व्यावसायिक खरिदकर्ता पोर्टल — ' : 'Commercial Buyer Portal — ') + state.user.organization_name + '</h2>' +
          '<p class="muted-text">' + (isNe ? 'तलका प्रमाणित बाली हेर्नुहोस् र खरिद प्रस्ताव पठाउन "प्रस्ताव पठाउनुहोस्" क्लिक गर्नुहोस्।' : 'Browse verified harvests below and click "Make Offer" to submit a direct purchase bid.') + '</p>' +
        '</div>' +
        '<span class="status-pill pill-green">' + (isNe ? 'प्रमाणित खरिदकर्ता' : 'Verified Commercial Buyer') + '</span>' +
      '</div>';
  }

  async function loadMyListings() {
    if (!state.user || state.user.role !== 'farmer') {
      state.myListings = [];
      return;
    }
    try {
      const data = await apiFetch('/api/my-listings');
      state.myListings = data.listings || [];
    } catch (_err) {
      state.myListings = FALLBACK_LISTINGS.filter((item) => item.farmer_id === state.user.id);
    }
    renderRoleActionPanel();
  }

  async function cancelMyLot(listingId) {
    const isNe = state.lang === 'ne';
    const confirmMsg = isNe
      ? 'के तपाईं यो बाली लट रद्द गर्न निश्चित हुनुहुन्छ?'
      : 'Are you sure you want to cancel this harvest lot?';
    if (!window.confirm(confirmMsg)) return;

    try {
      await apiFetch('/api/listings/' + listingId + '/cancel', { method: 'POST' });
    } catch (err) {
      if (!isStaticServerMissingApi(err)) {
        showToast(err.message);
        return;
      }
      const fb = FALLBACK_LISTINGS.find((l) => l.id === listingId);
      if (fb) fb.status = 'cancelled';
      state.offers.forEach((o) => {
        if (o.listing_id === listingId && o.status === 'pending') {
          o.status = 'cancelled';
        }
      });
    }

    showToast(isNe ? 'बाली लट सफलतापूर्वक रद्द गरियो।' : 'Lot cancelled successfully');
    await Promise.all([loadMyListings(), loadListings(), loadOffers()]);
  }

  async function respondOffer(offerId, action) {
    try {
      await apiFetch('/api/offers/' + offerId, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      await Promise.all([loadListings(), loadMyListings(), loadOffers()]);
    } catch (_err) {
      const target = state.offers.find((o) => o.id === offerId);
      if (target) target.status = action === 'accept' ? 'accepted' : 'rejected';
      renderRoleActionPanel();
    }
    showToast(action === 'accept' ? 'Offer accepted.' : 'Offer declined.');
  }

  async function loadOffers() {
    if (!state.user) return;
    try {
      const data = await apiFetch('/api/offers');
      state.offers = state.user.role === 'farmer' ? data.incoming : data.outgoing;
      renderRoleActionPanel();
    } catch (_err) {
      renderRoleActionPanel();
    }
  }

  async function loadListings() {
    const crop = document.getElementById('filterCrop').value;
    const district = document.getElementById('filterDistrict').value;

    try {
      const params = new URLSearchParams({ crop, district, status: 'active' });
      const data = await apiFetch('/api/listings?' + params.toString());
      state.listings = (data.listings || []).slice(0, 9);
    } catch (_err) {
      state.listings = FALLBACK_LISTINGS.filter((item) => {
        const matchCrop = crop === 'ALL' || item.crop_name === crop;
        const matchDist = district === 'ALL' || item.district === district;
        return item.status === 'active' && matchCrop && matchDist;
      });
    }
    renderHarvestCards();
  }

  function renderHarvestCards() {
    const grid = document.getElementById('harvestCardsGrid');
    const countEl = document.getElementById('listingCountText');
    const isNe = state.lang === 'ne';

    countEl.textContent = isNe
      ? state.listings.length + ' प्रमाणित बाली उपलब्ध'
      : 'Showing ' + state.listings.length + ' verified harvest lots';

    grid.innerHTML = '';

    if (!state.listings.length) {
      grid.innerHTML =
        '<div class="card" style="grid-column:1/-1;text-align:center"><p class="muted-text">No verified harvests match the selected crop or district.</p></div>';
      return;
    }

    state.listings.forEach((item) => {
      const photo = getCropImage(item.crop_name, item.image_data);
      const fallbackPhoto = getCategoryFallback(item.crop_name);
      const displayCrop = getCropDisplayName(item.crop_name);
      const card = document.createElement('article');
      card.className = 'harvest-card';

      card.innerHTML =
        '<img src="' + photo + '" alt="' + displayCrop + '" class="lot-card-img" loading="lazy" onerror="this.onerror=null;this.src=\'' + fallbackPhoto + '\'" />' +
        '<div class="harvest-body">' +
          '<div class="harvest-top">' +
            '<div>' +
              '<h3 class="harvest-crop">' + displayCrop + '</h3>' +
              '<div class="harvest-variety">' + item.variety + '</div>' +
            '</div>' +
            '<span class="verified-badge">' + (isNe ? 'प्रमाणित किसान' : 'Verified Farmer') + '</span>' +
          '</div>' +
          '<div class="harvest-meta">' +
            '<div><span>' + (isNe ? 'जिल्ला' : 'District') + '</span><strong>' + item.district + '</strong></div>' +
            '<div><span>' + (isNe ? 'परिमाण' : 'Quantity') + '</span><strong>' + Number(item.quantity_kg).toLocaleString('en-US') + ' kg</strong></div>' +
            '<div><span>' + (isNe ? 'सहकारी' : 'Producer') + '</span><strong>' + item.farmer_name + '</strong></div>' +
            '<div><span>' + (isNe ? 'ग्रेड' : 'Grade') + '</span><strong>' + item.quality_grade + '</strong></div>' +
          '</div>' +
          '<div class="harvest-footer">' +
            '<div class="harvest-price">NPR ' + Number(item.asking_price_npr).toFixed(1) + ' <span>/ kg</span></div>' +
            '<button type="button" class="btn btn-emerald make-offer-btn" data-id="' + item.id + '">' +
              (isNe ? 'प्रस्ताव पठाउनुहोस्' : 'Make Offer') +
            '</button>' +
          '</div>' +
        '</div>';

      grid.appendChild(card);
    });

    grid.querySelectorAll('.make-offer-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const listing = state.listings.find((l) => l.id === Number(btn.getAttribute('data-id')));
        if (!listing) return;

        if (!state.user) {
          showToast('Please sign in or register as a Commercial Buyer to make an offer.');
          openAuthModal('register', 'buyer');
          return;
        }
        if (state.user.role !== 'buyer') {
          showToast('Please sign in with a Commercial Buyer account to submit purchase offers.');
          return;
        }

        document.getElementById('offerListingId').value = String(listing.id);
        document.getElementById('offerPrice').value = String(listing.asking_price_npr);
        document.getElementById('offerQty').value = String(listing.quantity_kg);
        document.getElementById('offerQty').max = String(listing.quantity_kg);
        document.getElementById('offerSummaryText').textContent =
          listing.crop_name + ' (' + listing.district + ') · ' + listing.quantity_kg + ' kg @ NPR ' + listing.asking_price_npr + '/kg';
        document.getElementById('offerModal').classList.remove('hidden');
      });
    });
  }

  // [GROUP 6: MARKET PRICE VALUATION & CHART.JS TREND]
  // Contribution: Computes fair wholesale NPR prices by crop/district/quantity and renders the 7-day price trend chart.

  async function loadMarketValuation() {
    const crop = document.getElementById('valCrop').value;
    const district = document.getElementById('valDistrict').value;
    const qty = Number(document.getElementById('valQuantity').value) || 1500;
    const isRetail = state.marketType === 'retail';
    const isNe = state.lang === 'ne';

    document.getElementById('marketTypeWholesaleBtn').classList.toggle('active', !isRetail);
    document.getElementById('marketTypeRetailBtn').classList.toggle('active', isRetail);
    document.getElementById('valPriceKicker').textContent = isRetail
      ? isNe ? 'सिफारिस गरिएको खुद्रा मूल्य' : 'RECOMMENDED RETAIL PRICE'
      : isNe ? 'सिफारिस गरिएको थोक मूल्य' : 'RECOMMENDED WHOLESALE PRICE';

    let pricePerKg;
    let totalNpr;
    let bestHubName;
    let trend;
    let kalimatiItems = FALLBACK_KALIMATI_LIVE.map((row) =>
      isRetail
        ? {
            ...row,
            min_npr: Number((row.min_npr * 1.2).toFixed(1)),
            max_npr: Number((row.max_npr * 1.2).toFixed(1)),
            avg_npr: Number((row.avg_npr * 1.2).toFixed(1)),
          }
        : row
    );
    let kalimatiDate = '2026-12-13';
    let kalimatiSource = isRetail ? 'Offline Retail Reference (+20%)' : 'Offline Wholesale Reference';

    try {
      const data = await apiFetch(
        '/api/market-rates?crop=' + encodeURIComponent(crop) +
        '&grade=Grade%20A&quantity_kg=' + encodeURIComponent(qty) +
        '&district=' + encodeURIComponent(district) +
        '&type=' + encodeURIComponent(state.marketType)
      );
      pricePerKg = data.valuation.recommended_price_npr;
      totalNpr = data.valuation.estimated_total_npr;
      bestHubName = data.valuation.best_hub.hub + ' (' + formatNPR(data.valuation.best_hub.net_profit_npr) + ')';
      trend = data.valuation.trend_7day;
      if (Array.isArray(data.kalimati_live) && data.kalimati_live.length) {
        kalimatiItems = data.kalimati_live;
      }
      kalimatiDate = data.kalimati_date || kalimatiDate;
      kalimatiSource = data.kalimati_source || kalimatiSource;
    } catch (_err) {
      const ref = FALLBACK_MARKET_BASE[crop] || { modal: 48, bestHub: 'Kalimati' };
      const typeMult = isRetail ? 1.2 : 1.0;
      pricePerKg = Number((ref.modal * typeMult * 1.05).toFixed(1));
      totalNpr = Math.round(pricePerKg * qty);
      bestHubName = ref.bestHub + ' (' + formatNPR(totalNpr - 2800) + ')';
      const factors = [0.92, 0.94, 0.96, 0.95, 0.98, 1.0, 1.03];
      trend = factors.map((f, idx) => ({
        day: idx < 6 ? 'Day -' + (6 - idx) : 'Today',
        price_npr: Number((pricePerKg * f).toFixed(1)),
      }));
    }

    document.getElementById('valPriceFigure').textContent = 'NPR ' + pricePerKg + ' / kg';
    document.getElementById('valPriceSummary').textContent =
      'Estimated ' + (isRetail ? 'retail' : 'wholesale') + ' value for ' + qty.toLocaleString('en-US') + ' kg from ' + district + ': ' + formatNPR(totalNpr);
    document.getElementById('valBestHubName').textContent = bestHubName;

    document.getElementById('kalimatiDateText').textContent =
      'Daily ' + (isRetail ? 'retail' : 'wholesale') + ' prices for ' + kalimatiDate + ' (NPR per KG)';
    document.getElementById('kalimatiSourceBadge').textContent = kalimatiSource;

    const liveBody = document.getElementById('kalimatiLiveBody');
    liveBody.innerHTML = '';
    kalimatiItems.forEach((row) => {
      const tr = document.createElement('tr');
      const rowImg = getCropImage(row.commodity);
      const rowFallback = getCategoryFallback(row.commodity);
      tr.innerHTML =
        '<td>' +
          '<div class="market-commodity-cell">' +
            '<img src="' + rowImg + '" alt="' + row.commodity + '" loading="lazy" class="lot-thumb-48" onerror="this.onerror=null;this.src=\'' + rowFallback + '\'" />' +
            '<strong>' + row.commodity + '</strong>' +
          '</div>' +
        '</td>' +
        '<td>' + (row.unit || 'KG') + '</td>' +
        '<td class="num">' + Number(row.min_npr).toFixed(1) + '</td>' +
        '<td class="num">' + Number(row.max_npr).toFixed(1) + '</td>' +
        '<td class="num"><strong>NPR ' + Number(row.avg_npr).toFixed(1) + '</strong></td>';
      liveBody.appendChild(tr);
    });

    renderPriceTrendChart(trend);
  }

  function renderPriceTrendChart(trend) {
    const ctx = document.getElementById('priceTrendChart').getContext('2d');
    const labels = trend.map((d) => d.day);
    const values = trend.map((d) => d.price_npr);
    const isDark = state.theme === 'dark';
    const tickColor = isDark ? '#94a3b8' : '#475569';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 41, 66, 0.08)';

    if (state.priceChart) {
      state.priceChart.data.labels = labels;
      state.priceChart.data.datasets[0].data = values;
      state.priceChart.update();
      return;
    }

    state.priceChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Wholesale Price Trend (NPR / kg)',
            data: values,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            borderWidth: 2.5,
            tension: 0.25,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            labels: { color: isDark ? '#f1f5f9' : '#0f2942' },
          },
        },
        scales: {
          x: { ticks: { color: tickColor }, grid: { color: gridColor } },
          y: { beginAtZero: false, ticks: { color: tickColor }, grid: { color: gridColor } },
        },
      },
    });
  }

  // [GROUP 7: AI CROP DOCTOR (TENSORFLOW.JS + CANVAS VISION)]
  // Contribution: Extracts leaf lesion colors in browser, classifies pathology via FastAPI/fallback, and renders treatment steps.

  async function initMobileNet() {
    const badge = document.getElementById('mlEngineBadge');
    try {
      if (window.mobilenet) {
        state.mobilenetModel = await window.mobilenet.load({ version: 2, alpha: 1.0 });
        badge.textContent = 'TensorFlow.js MobileNet Ready';
        badge.className = 'status-pill pill-green';
      } else {
        badge.textContent = 'Canvas Vision Ready';
      }
    } catch (_err) {
      badge.textContent = 'Canvas Vision Ready';
    }
  }

  function drawSampleLeaf(sampleType, shouldDiagnose = true) {
    const canvas = document.getElementById('leafCanvas');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 224, 224);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(112, 112, 60, 90, 0.2, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle =
      sampleType === 'chlorosis'
        ? '#ca8a04'
        : sampleType === 'blight'
        ? '#3f6212'
        : sampleType === 'rust'
        ? '#4d7c0f'
        : '#15803d';
    ctx.fillRect(0, 0, 224, 224);

    if (sampleType === 'blight') {
      ctx.fillStyle = '#271a12';
      for (let i = 0; i < 24; i++) {
        ctx.beginPath();
        ctx.arc(62 + ((i * 37) % 100), 40 + ((i * 53) % 140), 7 + (i % 5), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sampleType === 'rust') {
      ctx.fillStyle = '#c2410c';
      for (let i = 0; i < 34; i++) {
        ctx.beginPath();
        ctx.arc(64 + ((i * 29) % 96), 42 + ((i * 47) % 136), 4 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sampleType === 'chlorosis') {
      ctx.fillStyle = '#eab308';
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.arc(66 + ((i * 31) % 94), 46 + ((i * 41) % 132), 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    if (shouldDiagnose) {
      runLeafAnalysis();
    }
  }

  async function runLeafAnalysis() {
    const canvas = document.getElementById('leafCanvas');
    const ctx = canvas.getContext('2d');
    const data = ctx.getImageData(0, 0, 224, 224).data;

    let leafPixels = 0;
    let greenCnt = 0;
    let yellowCnt = 0;
    let necroticCnt = 0;
    let rustCnt = 0;
    let contrastSum = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (r > 230 && g > 230 && b > 230) continue;
      leafPixels++;

      if (r < 85 && g < 80 && b < 75) necroticCnt++;
      else if (r > 150 && g > 45 && g < 125 && b < 70) rustCnt++;
      else if (r > 140 && g > 125 && b < 90) yellowCnt++;
      else if (g >= r && g >= b) greenCnt++;

      if (i >= 4) {
        const prev = (data[i - 4] + data[i - 3] + data[i - 2]) / 3;
        const cur = (r + g + b) / 3;
        contrastSum += Math.abs(cur - prev);
      }
    }

    const denom = Math.max(1, leafPixels);
    const features = {
      green_vitality: Number(Math.min(1, greenCnt / denom).toFixed(3)),
      yellowing_ratio: Number(Math.min(1, yellowCnt / denom).toFixed(3)),
      necrotic_density: Number(Math.min(1, necroticCnt / denom).toFixed(3)),
      rust_spot_ratio: Number(Math.min(1, rustCnt / denom).toFixed(3)),
      blight_texture: Number(Math.min(1, (contrastSum / denom) / 40).toFixed(3)),
      mobilenet_top_classes: [],
    };

    if (state.mobilenetModel) {
      try {
        const preds = await state.mobilenetModel.classify(canvas);
        features.mobilenet_top_classes = preds.map((p) => p.className);
      } catch (_e) {
        features.mobilenet_top_classes = [];
      }
    }

    state.lastFeatures = features;
    const cropName = document.getElementById('aiCropSelect').value;
    const imageBase64 = canvas.toDataURL('image/jpeg', 0.9);

    document.getElementById('aiConditionTitle').textContent = 'Analyzing leaf image...';
    document.getElementById('aiSeverityText').textContent = 'Contacting Kindwise Crop.health API...';

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (state.token) {
        headers.Authorization = 'Bearer ' + state.token;
      }
      const res = await fetch('/api/ai/diagnose', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          crop_name: cropName,
          quantity_kg: 1500,
          image_base64: imageBase64,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.status === 400 || res.status === 502) {
        renderDiagnosisKeyError(payload.detail || 'API configuration error.');
        return;
      }
      if (!res.ok) {
        throw new Error(payload.detail || 'HTTP ' + res.status);
      }
      renderDiagnosisResult(payload);
    } catch (_err) {
      // Static Live Server (:5500) offline fallback
      const fallback = localPathologyFallback(cropName, features);
      fallback.provider = 'Offline Canvas Vision Fallback';
      renderDiagnosisResult(fallback);
    }
  }

  function renderDiagnosisKeyError(message) {
    document.getElementById('aiProviderTag').textContent = 'KINDWISE API CONFIGURATION REQUIRED';
    document.getElementById('aiConditionTitle').textContent = 'Crop.health API Key Missing';
    const badge = document.getElementById('aiConfidenceBadge');
    badge.textContent = 'Key Required';
    badge.className = 'status-pill pill-amber';
    document.getElementById('aiSeverityText').textContent = message;
    const listEl = document.getElementById('aiTreatmentList');
    listEl.innerHTML =
      '<li>Open <code>.env</code> in the project root (or Vercel Environment Variables).</li>' +
      '<li>Set <code>CROP_HEALTH_API_KEY</code> to your Kindwise Crop.health API key and retry.</li>';
    document.getElementById('aiSimilarImages').classList.add('hidden');
  }

  function localPathologyFallback(cropName, f) {
    if (f.necrotic_density >= 0.14) {
      const isPaddy = cropName.indexOf('Paddy') !== -1;
      return {
        detected_condition: isPaddy ? 'Rice Blast (Magnaporthe oryzae)' : 'Late Blight (Phytophthora infestans)',
        confidence_score: 91.2,
        severity: 'High',
        treatment_plan:
          '1. Apply recommended protective fungicide within 24 hours in calm morning weather.\n' +
          '2. Remove severely affected lower leaves and drain standing water.\n' +
          '3. Harvest unaffected produce early and dry under cover if humidity stays high.',
      };
    }
    if (f.rust_spot_ratio >= 0.09) {
      return {
        detected_condition: 'Fungal Leaf Rust (Puccinia spp.)',
        confidence_score: 88.5,
        severity: 'Moderate',
        treatment_plan:
          '1. Apply sulfur wettable powder or Propiconazole spray at early pustule stage.\n' +
          '2. Improve airflow between crop rows and avoid late-evening overhead watering.\n' +
          '3. Separate affected lots before transport.',
      };
    }
    if (f.yellowing_ratio >= 0.22) {
      return {
        detected_condition: 'Nitrogen / Potassium Deficiency',
        confidence_score: 86.0,
        severity: 'Moderate',
        treatment_plan:
          '1. Apply balanced foliar Urea (2%) and Potassium Sulfate spray in early morning.\n' +
          '2. Inspect root-zone drainage and soil moisture.\n' +
          '3. Re-evaluate leaf color after 5–7 days.',
      };
    }
    return {
      detected_condition: 'Healthy Crop Foliage',
      confidence_score: 95.4,
      severity: 'Healthy',
      treatment_plan:
        '1. Leaf chlorophyll vitality is strong with no active pathogen detected.\n' +
        '2. Follow standard 3-Dry-Day harvest window before cutting.\n' +
        '3. Lot qualifies for Grade A listing on AgriPulse Exchange.',
    };
  }

  function renderDiagnosisResult(res) {
    document.getElementById('aiProviderTag').textContent = res.provider || 'DIAGNOSTIC RESULT';
    document.getElementById('aiConditionTitle').textContent =
      res.detected_condition + (res.scientific_name ? ' (' + res.scientific_name + ')' : '');
    const badge = document.getElementById('aiConfidenceBadge');
    badge.textContent = res.confidence_score + '% Confidence';
    badge.className =
      'status-pill ' +
      (res.severity === 'High' ? 'pill-red' : res.severity === 'Moderate' ? 'pill-amber' : 'pill-green');

    document.getElementById('aiSeverityText').textContent =
      'Severity Level: ' + res.severity + (res.crop_name ? ' · Crop: ' + res.crop_name : '');

    const listEl = document.getElementById('aiTreatmentList');
    listEl.innerHTML = '';
    res.treatment_plan
      .split('\n')
      .map((line) => line.replace(/^\d+\.\s*/, '').trim())
      .filter(Boolean)
      .forEach((step) => {
        const li = document.createElement('li');
        li.textContent = step;
        listEl.appendChild(li);
      });

    const simRow = document.getElementById('aiSimilarImages');
    if (Array.isArray(res.similar_images) && res.similar_images.length) {
      simRow.innerHTML = res.similar_images
        .map((url) => '<img src="' + url + '" alt="Reference pathogen sample" class="similar-thumb" />')
        .join('');
      simRow.classList.remove('hidden');
    } else {
      simRow.classList.add('hidden');
      simRow.innerHTML = '';
    }
  }

  // [GROUP 8: HARVEST TIMING & MILL COORDINATOR]
  // Contribution: Displays the 3-dry-day weather verdict, 3-day outlook, and reserves cooperative mill capacity slots.

  async function loadHarvestTiming() {
    const district = document.getElementById('timingDistrictSelect').value;
    let weather;
    let slot;
    let bookings = [];

    try {
      const data = await apiFetch('/api/logistics?district=' + encodeURIComponent(district));
      weather = data.weather;
      slot = data.mill_slots.find((s) => s.hub === district) || data.mill_slots[0];
      bookings = data.bookings || [];
    } catch (_err) {
      const fb = FALLBACK_LOGISTICS[district] || FALLBACK_LOGISTICS.Chitwan;
      weather = fb;
      slot = fb.slot;
      bookings = fb.bookings || [];
    }

    state.activeTimingSlotId = slot.id;
    const isNe = state.lang === 'ne';

    document.getElementById('timingVerdictHeading').textContent =
      weather.status === 'green'
        ? isNe ? 'आजै काट्न सुरक्षित' : 'Safe to Harvest Today'
        : weather.status === 'amber'
        ? isNe ? '१–२ दिन पर्खनुहोस्' : 'Wait 1–2 Days'
        : isNe ? 'छिटो काटी ड्रायरमा सुकाउनुहोस्' : 'Harvest & Use Dryer';

    document.getElementById('timingVerdictDetail').textContent = isNe
      ? weather.verdict_ne
      : weather.verdict_en;

    const pill = document.getElementById('timingVerdictStatus');
    pill.textContent =
      weather.status === 'green'
        ? isNe ? '३ सुक्खा दिन अगाडि' : '3 DRY DAYS AHEAD'
        : weather.status === 'amber'
        ? isNe ? 'सुक्खा समय पर्खनुहोस्' : 'WAIT FOR DRY WINDOW'
        : isNe ? 'वर्षा चेतावनी' : 'RAIN ALERT';
    pill.className =
      'status-pill ' +
      (weather.status === 'green' ? 'pill-green' : weather.status === 'amber' ? 'pill-amber' : 'pill-red');

    const srcEl = document.getElementById('timingWeatherSource');
    if (srcEl) {
      srcEl.textContent = weather.weather_source || 'Open-Meteo Live Forecast';
      srcEl.className =
        'status-pill ' +
        ((weather.weather_source || '').indexOf('Open-Meteo') !== -1 ? 'pill-green' : 'pill-neutral');
    }

    const humPart = typeof weather.humidity_pct === 'number' ? ' · ' + weather.humidity_pct + '% RH' : '';
    document.getElementById('timingWeatherTitle').textContent =
      district + ' (' + weather.temp_c + '°C' + humPart + ')';

    const daysList = document.getElementById('timingDaysList');
    daysList.innerHTML = '';
    (weather.days || []).slice(0, 5).forEach((d) => {
      const row = document.createElement('div');
      row.className = 'timing-day-row';
      const precipText = typeof d.precip_mm === 'number' ? ' · ' + d.precip_mm + ' mm' : '';
      row.innerHTML =
        '<strong>' + d.day + '</strong>' +
        '<span>' + d.temp_c + '°C · ' + (isNe ? 'वर्षा ' : 'Rain ') + d.rain_pct + '%' + precipText + '</span>' +
        '<span class="status-pill ' + (d.dry ? 'pill-green' : 'pill-red') + '">' +
          (d.dry ? (isNe ? 'सुक्खा' : 'Dry') : (isNe ? 'वर्षा' : 'Wet')) +
        '</span>';
      daysList.appendChild(row);
    });

    document.getElementById('timingMillFacility').textContent = slot.facility;
    document.getElementById('timingMillSlotInfo').textContent =
      (isNe ? 'खुला पालो: ' : 'Next open slot: ') + slot.day + ', ' + slot.window;
    document.getElementById('timingMillRemaining').textContent =
      (isNe ? 'बाँकी क्षमता: ' : 'Available capacity: ') +
      slot.remaining_mt +
      ' / ' +
      slot.capacity_mt +
      ' MT';

    const bookingsEl = document.getElementById('timingBookingsList');
    if (bookingsEl) {
      if (!bookings.length) {
        bookingsEl.innerHTML =
          '<p class="muted-text" style="font-size:0.84rem">' +
            (isNe ? 'यस मिलमा हाल कुनै बुकिङ छैन।' : 'No recent bookings recorded yet for this district.') +
          '</p>';
      } else {
        bookingsEl.innerHTML = bookings
          .slice(0, 3)
          .map(
            (b) =>
              '<div class="mill-booking-item">' +
                '<span><strong>' + b.farmer_name + '</strong> · ' + b.quantity_mt + ' MT</span>' +
                '<span class="status-pill pill-green">' + (isNe ? 'पक्का' : 'Confirmed') + '</span>' +
              '</div>'
          )
          .join('');
      }
    }
  }

  // [GROUP 9: NAVIGATION ROUTER & APPLICATION BOOTSTRAP]
  // Contribution: Switches active portal views, binds all UI event listeners, and initializes data on page load.

  function closeMobileMenu() {
    const collapse = document.getElementById('navCollapse');
    const menuBtn = document.getElementById('mobileMenuBtn');
    if (collapse) collapse.classList.remove('open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }

  function switchView(viewName) {
    state.activeView = viewName;
    document.querySelectorAll('.nav-link').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
    });
    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === 'view-' + viewName);
    });

    closeMobileMenu();
    if (viewName === 'prices' && state.priceChart) state.priceChart.resize();
  }

  async function init() {
    // Mobile Hamburger Toggle & Responsive Resize Sync
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const navCollapse = document.getElementById('navCollapse');
    if (mobileMenuBtn && navCollapse) {
      mobileMenuBtn.addEventListener('click', () => {
        const isOpen = navCollapse.classList.toggle('open');
        mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
      });
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      if (window.innerWidth > 1024) closeMobileMenu();
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (state.priceChart) state.priceChart.resize();
      }, 120);
    });

    // Nav Links
    document.querySelectorAll('.nav-link').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-view')));
    });

    document.getElementById('brandHomeLink').addEventListener('click', (e) => {
      e.preventDefault();
      switchView('marketplace');
    });

    // Theme toggle
    applyTheme();
    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
    });

    // Language toggle
    document.getElementById('langEnBtn').addEventListener('click', () => {
      state.lang = 'en';
      applyLanguage();
      loadHarvestTiming();
    });
    document.getElementById('langNeBtn').addEventListener('click', () => {
      state.lang = 'ne';
      applyLanguage();
      loadHarvestTiming();
    });

    // Auth Modal
    document.getElementById('closeAuthModalBtn').addEventListener('click', () => {
      document.getElementById('authModal').classList.add('hidden');
    });

    document.querySelectorAll('#authRoleCards .role-choice-card').forEach((card) => {
      card.addEventListener('click', () => {
        selectAuthRole(card.getAttribute('data-auth-role'));
      });
    });

    document.getElementById('regRole').addEventListener('change', (e) => {
      selectAuthRole(e.target.value);
    });

    document.getElementById('tabSignIn').addEventListener('click', () => {
      openAuthModal('login', document.getElementById('regRole').value);
    });
    document.getElementById('tabRegister').addEventListener('click', () => {
      openAuthModal('register', document.getElementById('regRole').value);
    });

    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthError();
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;
      try {
        const data = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setSignedInSession(data.access_token, data.user);
        showToast('Signed in as ' + data.user.full_name + '.');
      } catch (err) {
        if (isStaticServerMissingApi(err)) {
          try {
            const localData = loginLocalAccount(email, password);
            setSignedInSession(localData.access_token, localData.user);
            showToast('Signed in as ' + localData.user.full_name + '.');
            return;
          } catch (localErr) {
            showAuthError(localErr.message);
            showToast(localErr.message);
            return;
          }
        }
        showAuthError(err.message);
        showToast(err.message);
      }
    });

    document.getElementById('registerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthError();
      const payload = {
        role: document.getElementById('regRole').value,
        district: document.getElementById('regDistrict').value,
        full_name: document.getElementById('regName').value,
        organization_name: document.getElementById('regOrg').value,
        email: document.getElementById('regEmail').value,
        phone: document.getElementById('regPhone').value,
        password: document.getElementById('regPassword').value,
      };
      try {
        const data = await apiFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSignedInSession(data.access_token, data.user);
        showToast('Account registered and signed in as ' + data.user.full_name + '.');
      } catch (err) {
        if (isStaticServerMissingApi(err)) {
          try {
            const localData = registerLocalAccount(payload);
            setSignedInSession(localData.access_token, localData.user);
            showToast('Account registered and signed in as ' + localData.user.full_name + '.');
            return;
          } catch (localErr) {
            showAuthError(localErr.message);
            showToast(localErr.message);
            return;
          }
        }
        showAuthError(err.message);
        showToast(err.message);
      }
    });

    // Offer Modal
    document.getElementById('closeOfferModalBtn').addEventListener('click', () => {
      document.getElementById('offerModal').classList.add('hidden');
    });

    document.getElementById('offerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const listingId = Number(document.getElementById('offerListingId').value);
      const price = Number(document.getElementById('offerPrice').value);
      const qty = Number(document.getElementById('offerQty').value);
      const transport = document.getElementById('offerTransport').checked;

      try {
        await apiFetch('/api/offers', {
          method: 'POST',
          body: JSON.stringify({
            listing_id: listingId,
            offered_price_npr: price,
            quantity_kg: qty,
            transport_included: transport,
          }),
        });
      } catch (_err) {
        const target = state.listings.find((l) => l.id === listingId);
        state.offers.unshift({
          id: Date.now(),
          listing_id: listingId,
          crop_name: target ? target.crop_name : 'Harvest Lot',
          buyer_org: state.user.organization_name,
          quantity_kg: qty,
          offered_price_npr: price,
          status: 'pending',
        });
      }
      document.getElementById('offerModal').classList.add('hidden');
      showToast('Purchase offer submitted at NPR ' + price + '/kg.');
    });

    // Marketplace Filters
    document.getElementById('filterCrop').addEventListener('change', loadListings);
    document.getElementById('filterDistrict').addEventListener('change', loadListings);

    // Market Prices
    document.getElementById('checkFairPriceBtn').addEventListener('click', loadMarketValuation);
    document.getElementById('valCrop').addEventListener('change', loadMarketValuation);
    document.getElementById('valDistrict').addEventListener('change', loadMarketValuation);
    document.getElementById('valQuantity').addEventListener('change', loadMarketValuation);
    document.getElementById('marketTypeWholesaleBtn').addEventListener('click', () => {
      state.marketType = 'wholesale';
      loadMarketValuation();
    });
    document.getElementById('marketTypeRetailBtn').addEventListener('click', () => {
      state.marketType = 'retail';
      loadMarketValuation();
    });

    // AI Crop Doctor
    document.getElementById('leafPhotoInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const img = new Image();
      img.onload = () => {
        const canvas = document.getElementById('leafCanvas');
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, 224, 224);
        ctx.drawImage(img, 0, 0, 224, 224);
        runLeafAnalysis();
        URL.revokeObjectURL(img.src);
      };
      img.src = URL.createObjectURL(file);
    });

    document.querySelectorAll('[data-sample]').forEach((btn) => {
      btn.addEventListener('click', () => drawSampleLeaf(btn.getAttribute('data-sample'), true));
    });
    document.getElementById('analyzeLeafBtn').addEventListener('click', runLeafAnalysis);

    // Harvest Timing
    document.getElementById('timingDistrictSelect').addEventListener('change', loadHarvestTiming);
    document.getElementById('bookMillTurnBtn').addEventListener('click', async () => {
      const district = document.getElementById('timingDistrictSelect').value;
      const qtySelect = document.getElementById('bookMillQtySelect');
      const qtyMt = qtySelect ? Number(qtySelect.value) || 2.0 : 2.0;
      try {
        const resp = await apiFetch('/api/logistics/book', {
          method: 'POST',
          body: JSON.stringify({
            slot_id: state.activeTimingSlotId,
            quantity_mt: qtyMt,
            farmer_name: state.user ? state.user.full_name : undefined,
          }),
        });
        showToast(resp.message);
        await loadHarvestTiming();
      } catch (err) {
        if (!isStaticServerMissingApi(err)) {
          showToast(err.message);
          return;
        }
        const fb = FALLBACK_LOGISTICS[district] || FALLBACK_LOGISTICS.Chitwan;
        fb.slot.remaining_mt = Math.max(0, Number((fb.slot.remaining_mt - qtyMt).toFixed(1)));
        fb.bookings = fb.bookings || [];
        fb.bookings.unshift({
          farmer_name: state.user ? state.user.full_name : 'Cooperative Producer',
          quantity_mt: qtyMt,
        });
        showToast('Reserved ' + qtyMt + ' MT at ' + fb.slot.facility + ' (' + fb.slot.day + ').');
        await loadHarvestTiming();
      }
    });

    // Boot
    populateCropDropdowns(state.lang);
    await restoreSession();
    applyLanguage();
    initMobileNet();
    drawSampleLeaf('blight', false);
    await Promise.all([loadListings(), loadMyListings(), loadOffers(), loadMarketValuation(), loadHarvestTiming()]);
  }

  document.addEventListener('DOMContentLoaded', init);
})();

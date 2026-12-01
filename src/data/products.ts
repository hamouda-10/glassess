export const SHEET_URLS: readonly string[] = [
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261201_071427_37674baf-49d2-4843-ba36-ec950b721853.png&w=3840&q=85',
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261201_072038_69d2fb68-588a-4346-b90b-8aef7a23605c.png&w=3840&q=85',
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261201_072039_4871323d-ce73-4288-91b6-947d2b798f8f.png&w=3840&q=85',
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261201_072041_a66a9de9-b1cb-4245-ad4f-5486caba45f4.png&w=3840&q=85',
];

export const SHEET_W = 3840;
export const SHEET_H = 2160;
export const EGP_RATE = 25;
export const UNDER_EGP_LIMIT = 3750; // equivalent to < $150

export interface Product {
  id: number;
  name: string;
  arabicName: string;
  materialLabel: string;
  priceUsd: number;
  priceEgp: number;
  sheet: number;
  x: number;
  y: number;
  w: number;
  h: number;
  round: boolean;
  aviator: boolean;
  metal: boolean;
  acetate: boolean;
  under150: boolean;
}

type RawTuple = [
  id: number,
  name: string,
  arabicName: string,
  priceUsd: number,
  sheet: number,
  x: number,
  y: number,
  w: number,
  h: number,
  tags: string
];

const RAW_PRODUCTS: RawTuple[] = [
  [0, 'Vela Round 48 Havana Green', 'فيلا الدائرية ٤٨ — أخضر هافانا', 78, 0, 63, 69, 843, 341, 'R C'],
  [1, 'Orla Round 55 Dark Havana', 'أورلا الدائرية ٥٥ — هافانا داكن', 258, 0, 1021, 71, 843, 340, 'R C'],
  [2, 'Nimo Round 53 Honey Green', 'نيمو الدائرية ٥٣ — عسلي أخضر', 248, 0, 1986, 72, 836, 336, 'R C'],
  [3, 'Seren Round 51 Black Smoke', 'سيرين الدائرية ٥١ — أسود دخاني', 238, 0, 2942, 67, 831, 344, 'R C'],
  [4, 'Arlo Round 49 Crystal Green', 'أرلو الدائرية ٤٩ — كريستال أخضر', 228, 0, 63, 501, 839, 350, 'R C'],
  [5, 'Juno Round 56 Smoke Crystal', 'جونو الدائرية ٥٦ — كريستال دخاني', 218, 0, 1023, 502, 837, 345, 'R C'],
  [6, 'Kite Round 54 Steel Blue', 'كايت الدائرية ٥٤ — أزرق فولاذي', 208, 0, 1983, 506, 836, 348, 'R C'],
  [7, 'Lumen Round 52 Champagne Fade', 'لومن الدائرية ٥٢ — شامبين متدرج', 198, 0, 2942, 504, 833, 352, 'R C'],
  [8, 'Rhea Round 50 Cream Brown', 'ريا الدائرية ٥٠ — كريمي بني', 188, 0, 64, 925, 842, 352, 'R C'],
  [9, 'Tova Round 48 Tortoise Green', 'توفا الدائرية ٤٨ — صدفي أخضر', 178, 0, 1028, 933, 835, 335, 'R C'],
  [10, 'Ines Round 55 Espresso Oval', 'إينيس البيضاوية ٥٥ — إسبرسو', 168, 0, 1984, 953, 841, 298, 'R C'],
  [11, 'Calder Round 53 Black Oval', 'كالدر البيضاوية ٥٣ — أسود', 158, 0, 2943, 962, 832, 285, 'R C'],
  [12, 'Mara Round 51 Slate Oval', 'مارا البيضاوية ٥١ — رمادي أردوازي', 148, 0, 63, 1369, 843, 309, 'R C'],
  [13, 'Vela Round 49 Honey Oval', 'فيلا البيضاوية ٤٩ — عسلي شفاف', 138, 0, 1022, 1369, 843, 312, 'R C'],
  [14, 'Orla Round 56 Crystal Blue Fade', 'أورلا الدائرية ٥٦ — أزرق كريستالي', 128, 0, 1982, 1358, 841, 338, 'R C'],
  [15, 'Nimo Round 54 Olive Green', 'نيمو الدائرية ٥٤ — زيتوني داكن', 118, 0, 2942, 1366, 834, 331, 'R C'],
  [16, 'Seren Round 52 Havana Fade', 'سيرين الدائرية ٥٢ — هافانا متدرج', 108, 0, 64, 1758, 843, 339, 'R C'],
  [17, 'Arlo Round 50 Grey Crystal', 'أرلو الدائرية ٥٠ — كريستال رمادي', 98, 0, 1021, 1767, 846, 327, 'R C'],
  [18, 'Juno Round 48 Cream Green', 'جونو الدائرية ٤٨ — كريمي أخضر', 88, 0, 1982, 1770, 840, 332, 'R C'],
  [19, 'Kite Round 55 Dark Tortoise', 'كايت الدائرية ٥٥ — صدفي داكن', 78, 0, 2945, 1770, 831, 333, 'R C'],
  [20, 'Lumen Pilot 53 Silver Smoke', 'لومن أفياتور ٥٣ — فضي دخاني', 258, 1, 53, 80, 854, 313, 'A M'],
  [21, 'Rhea Pilot 51 Gunmetal Green', 'ريا أفياتور ٥١ — معدن أخضر', 248, 1, 1011, 77, 867, 311, 'A M'],
  [22, 'Tova Pilot 49 Gold Octagon', 'توفا ثمانية ٤٩ — ذهبي معدني', 238, 1, 1987, 92, 838, 289, 'M'],
  [23, 'Ines Pilot 56 Rose Gold Fade', 'إينيس الدائرية ٥٦ — ذهب وردي', 228, 1, 2958, 99, 838, 291, 'R M'],
  [24, 'Calder Pilot 54 Black Browline', 'كالدر كلاسيك ٥٤ — حاجب أسود', 218, 1, 56, 521, 853, 294, 'M'],
  [25, 'Mara Pilot 52 Steel Shield', 'مارا درع ٥٢ — فولاذي لامع', 208, 1, 1014, 530, 874, 301, 'M'],
  [26, 'Vela Pilot 50 Silver Octagon Fade', 'فيلا أفياتور ٥٠ — ثماني فضي', 198, 1, 1987, 533, 866, 304, 'A M'],
  [27, 'Orla Pilot 48 Mirror Shield', 'أورلا مرآة ٤٨ — إطار معدني', 188, 1, 2950, 545, 850, 290, 'M'],
  [28, 'Nimo Pilot 55 Gold Green', 'نيمو أفياتور ٥٥ — ذهبي وأخضر', 178, 1, 44, 936, 882, 328, 'A M'],
  [29, 'Seren Pilot 53 Gunmetal Fade', 'سيرين أفياتور ٥٣ — دخاني متدرج', 168, 1, 990, 947, 893, 313, 'A M'],
  [30, 'Arlo Pilot 51 Gold Round Green', 'أرلو دائرية ٥١ — ذهبي أخضر', 158, 1, 1992, 954, 849, 305, 'R M'],
  [31, 'Juno Pilot 49 Steel Rectangle', 'جونو أفياتور ٤٩ — مستطيل فولاذي', 148, 1, 2950, 984, 850, 266, 'A M'],
  [32, 'Kite Pilot 56 Black Hexagon', 'كايت سداسية ٥٦ — أسود معدني', 138, 1, 52, 1396, 852, 285, 'M'],
  [33, 'Lumen Pilot 54 Silver Mirror', 'لومن أفياتور ٥٤ — مرآة فضية', 128, 1, 1006, 1377, 865, 309, 'A M'],
  [34, 'Rhea Pilot 52 Havana Browline', 'ريا كلاسيك ٥٢ — حاجب هافانا', 118, 1, 1967, 1386, 859, 295, 'M'],
  [35, 'Tova Pilot 50 Gunmetal Blue', 'توفا أفياتور ٥٠ — معدن أزرق', 108, 1, 2960, 1390, 838, 295, 'R A M'],
  [36, 'Ines Pilot 48 Gold Shield Fade', 'إينيس ٤٨ — درع ذهبي متدرج', 98, 1, 54, 1781, 853, 303, 'M'],
  [37, 'Calder Pilot 55 Gold Hexagon Fade', 'كالدر سداسية ٥٥ — ذهبي متدرج', 88, 1, 1008, 1787, 874, 306, 'M'],
  [38, 'Mara Pilot 53 Gunmetal Pilot Blue', 'مارا أفياتور ٥٣ — أزرق معدني', 78, 1, 1987, 1793, 842, 296, 'A M'],
  [39, 'Vela Pilot 51 Silver Oval Smoke', 'فيلا أفياتور ٥١ — بيضاوي فضي', 258, 1, 2949, 1809, 851, 257, 'R A M'],
  [40, 'Orla Frame 49 Black Square', 'أورلا مربعة ٤٩ — أسود لامع', 248, 2, 66, 77, 831, 331, 'C'],
  [41, 'Nimo Frame 56 Havana Slim', 'نيمو رفيعة ٥٦ — هافانا كلاسيك', 238, 2, 1013, 135, 850, 249, 'C'],
  [42, 'Seren Frame 54 Steel Blue Square', 'سيرين مربعة ٥٤ — أزرق فولاذي', 228, 2, 1988, 87, 840, 319, 'C'],
  [43, 'Arlo Frame 52 Tortoise Oversize', 'أرلو واسعة ٥٢ — صدفي فاخر', 218, 2, 2971, 64, 816, 356, 'C'],
  [44, 'Juno Frame 50 Black Cat-Eye', 'جونو عين القطة ٥٠ — أسود', 208, 2, 64, 476, 840, 344, 'C'],
  [45, 'Kite Frame 48 Ivory Cat-Eye', 'كايت عين القطة ٤٨ — عاجي', 198, 2, 1023, 501, 839, 322, 'C'],
  [46, 'Lumen Frame 55 Olive Cat-Eye', 'لومن عين القطة ٥٥ — زيتوني', 188, 2, 1991, 501, 837, 336, 'C'],
  [47, 'Rhea Frame 53 Wine Butterfly', 'ريا فراشة ٥٣ — نبيذي عميق', 178, 2, 2963, 488, 821, 356, 'C'],
  [48, 'Tova Frame 51 Black Two-Tone', 'توفا ثنائية اللون ٥١ — أسود', 168, 2, 62, 902, 838, 323, 'C'],
  [49, 'Ines Frame 49 Crystal Square', 'إينيس مربعة ٤٩ — كريستال صافي', 158, 2, 1023, 903, 841, 338, 'C'],
  [50, 'Calder Frame 56 Havana Square', 'كالدر مربعة ٥٦ — هافانا دافئ', 148, 2, 1984, 908, 847, 327, 'C'],
  [51, 'Mara Frame 54 Slate Rectangle', 'مارا مستطيلة ٥٤ — رمادي أردوازي', 138, 2, 2950, 934, 839, 282, 'C'],
  [52, 'Vela Frame 52 Ivory Square', 'فيلا مربعة ٥٢ — عاجي أنيق', 128, 2, 68, 1305, 834, 338, 'C'],
  [53, 'Orla Frame 50 Crystal Cat-Eye', 'أورلا عين القطة ٥٠ — كريستال', 118, 2, 1027, 1330, 833, 321, 'C'],
  [54, 'Nimo Frame 48 Black Bold', 'نيمو جريئة ٤٨ — أسود سميك', 108, 2, 1986, 1303, 847, 348, 'C'],
  [55, 'Seren Frame 55 Tortoise Cat-Eye', 'سيرين عين القطة ٥٥ — صدفي', 98, 2, 2955, 1311, 839, 345, 'C'],
  [56, 'Arlo Frame 53 Olive Square', 'أرلو مربعة ٥٣ — زيتوني طبيعي', 88, 2, 55, 1723, 848, 336, 'C'],
  [57, 'Juno Frame 51 Wine Rectangle', 'جونو مستطيلة ٥١ — نبيذي', 78, 2, 1018, 1745, 852, 316, 'C'],
  [58, 'Kite Frame 49 Ivory Two-Tone', 'كايت ثنائية ٤٩ — عاجي متداخل', 258, 2, 1986, 1718, 846, 352, 'C'],
  [59, 'Lumen Frame 56 Champagne Crystal', 'لومن ٥٦ — كريستال شامبين', 248, 2, 2961, 1723, 832, 362, 'C'],
  [60, 'Rhea Edit 54 Ice Mirror Shield', 'ريا سبورت ٥٤ — مرآة ثلجية', 238, 3, 85, 66, 797, 359, '–'],
  [61, 'Tova Edit 52 Black Sport Wrap', 'توفا سبورت ٥٢ — التفاف أسود', 228, 3, 1037, 94, 806, 288, '–'],
  [62, 'Ines Edit 50 Navy Square', 'إينيس مربعة ٥٠ — كحلي فاخر', 218, 3, 2000, 87, 799, 330, 'C'],
  [63, 'Calder Edit 48 Silver Oval', 'كالدر بيضاوية ٤٨ — فضي معدني', 208, 3, 2950, 113, 822, 286, 'R M'],
  [64, 'Mara Edit 55 Black Clubline', 'مارا كلوب لاين ٥٥ — أسود', 198, 3, 68, 502, 821, 326, 'C'],
  [65, 'Vela Edit 53 White Ice Shield', 'فيلا درع ٥٣ — أبيض ثلجي', 188, 3, 1039, 484, 810, 356, '–'],
  [66, 'Orla Edit 51 Tortoise Block', 'أورلا بلوك ٥١ — صدفي هندسي', 178, 3, 1987, 494, 817, 344, 'C'],
  [67, 'Nimo Edit 49 Amber Rimless', 'نيمو بدون إطار ٤٩ — كهرماني', 168, 3, 2949, 511, 824, 313, 'M'],
  [68, 'Seren Edit 56 Graphite Shield', 'سيرين درع ٥٦ — جرافيت رياضي', 158, 3, 77, 914, 811, 342, '–'],
  [69, 'Arlo Edit 54 Grey Ice Sport', 'أرلو سبورت ٥٤ — رمادي ثلجي', 148, 3, 1035, 951, 815, 287, '–'],
  [70, 'Juno Edit 52 Black Butterfly', 'جونو فراشة ٥٢ — أسود كلاسيك', 138, 3, 1996, 915, 804, 354, 'C'],
  [71, 'Kite Edit 50 Black Green Shield', 'كايت درع ٥٠ — أسود وأخضر', 128, 3, 2953, 912, 820, 362, '–'],
  [72, 'Lumen Edit 48 Blue Oval', 'لومن بيضاوية ٤٨ — أزرق داكن', 118, 3, 57, 1339, 840, 331, 'R C'],
  [73, 'Rhea Edit 55 Gunmetal Half-Rim', 'ريا نصف إطار ٥٥ — رمادي معدني', 108, 3, 1034, 1351, 816, 304, 'M'],
  [74, 'Tova Edit 53 White Fire Shield', 'توفا درع ٥٣ — أبيض ناري', 98, 3, 2002, 1339, 801, 352, '–'],
  [75, 'Ines Edit 51 Matte Grey Square', 'إينيس مربعة ٥١ — رمادي مطفي', 88, 3, 2951, 1367, 825, 320, 'C'],
  [76, 'Calder Edit 49 Tortoise Kitten', 'كالدر كتن ٤٩ — صدفي ناعم', 78, 3, 67, 1744, 829, 324, 'C'],
  [77, 'Mara Edit 56 Graphite Mirror', 'مارا مرآة ٥٦ — جرافيت لامع', 258, 3, 1031, 1748, 821, 335, '–'],
  [78, 'Vela Edit 54 Silver Ice Pilot', 'فيلا أفياتور ٥٤ — فضي ثلجي', 248, 3, 2000, 1769, 794, 319, 'A M'],
  [79, 'Orla Edit 52 Sand Square', 'أورلا مربعة ٥٢ — رملي طبيعي', 238, 3, 2957, 1765, 817, 331, 'C'],
];

export const PRODUCTS: Product[] = RAW_PRODUCTS.map(
  ([id, name, arabicName, priceUsd, sheet, x, y, w, h, tags]) => {
    const tokens = tags.split(' ');
    const round = tokens.includes('R');
    const aviator = tokens.includes('A');
    const metal = tokens.includes('M');
    const acetate = tokens.includes('C');
    const priceEgp = priceUsd * EGP_RATE;

    const shapeParts: string[] = [];
    if (round) shapeParts.push('دائري');
    if (aviator) shapeParts.push('أفياتور');
    if (metal) shapeParts.push('إطار معدني');
    else if (acetate) shapeParts.push('إطار أسيتات');
    else shapeParts.push('تصميم رياضي');

    return {
      id,
      name,
      arabicName,
      materialLabel: shapeParts.join(' · '),
      priceUsd,
      priceEgp,
      sheet,
      x,
      y,
      w,
      h,
      round,
      aviator,
      metal,
      acetate,
      under150: priceUsd < 150,
    };
  }
);

export function formatEgp(amount: number): string {
  return `${Math.round(amount).toLocaleString('ar-EG')} ج.م`;
}

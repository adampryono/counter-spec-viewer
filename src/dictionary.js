const KOREAN_DICT = {
  // Process terms
  '전극': 'Electrode',
  '조립': 'Assembly',
  '활성화': 'Formation',
  '팩': 'Pack',
  '충방전': 'Charge-Discharge',
  '출하포장': 'Shipping & Packaging',
  '선분산': 'Pre-dispersion',
  '극판': 'Electrode Plate',
  '화성': 'Formation',
  '가공': 'Processing',
  '검사': 'Inspection',
  '포장': 'Packaging',
  '출하': 'Shipping',
  '이송': 'Transfer',
  '투입': 'Input / Loading',
  '배합': 'Mixing / Blending',
  '건조': 'Drying',
  '압연': 'Rolling / Pressing',
  '절단': 'Cutting',
  '권취': 'Winding',
  '적층': 'Stacking / Lamination',
  '주액': 'Electrolyte Injection',
  '충전': 'Charging',
  '방전': 'Discharging',
  '에이징': 'Aging',
  '디가싱': 'Degassing',
  '씰링': 'Sealing',
  '그레이딩': 'Grading',
  '선별': 'Sorting / Grading',
  '세정': 'Cleaning',
  '코팅': 'Coating',

  // Equipment terms
  '믹서': 'Mixer',
  '코터': 'Coater',
  '슬리터': 'Slitter',
  '와인더': 'Winder',
  '프레스': 'Press',
  '충방전기': 'Charger/Discharger',
  '출하포장기': 'Shipping Packer',
  '전극공급부': 'Electrode Supply Unit',
  '설비': 'Equipment',
  '호기': 'Unit No.',
  '리와인더': 'Rewinder',
  '노칭기': 'Notching Machine',
  '탭용접기': 'Tab Welder',
  '파우치': 'Pouch',
  '캔': 'Can',
  '컨베이어': 'Conveyor',
  '로봇': 'Robot',
  '비전': 'Vision System',
  '센서': 'Sensor',
  '히터': 'Heater',
  '펌프': 'Pump',
  '밸브': 'Valve',
  '탱크': 'Tank',
  '필터': 'Filter',
  '진공': 'Vacuum',

  // Document and test terms
  '사양서': 'Specification',
  '단동 테스트': 'Standalone Test',
  '연동 테스트': 'Integration Test',
  '입고전 검수': 'Pre-delivery Inspection',
  '결과서': 'Result Report',
  '배포용': 'Distribution Ver.',
  '구설비': 'Old Equipment',
  '신규설비': 'New Equipment',
  '개조': 'Retrofit',
  '미사용': 'Not in Use',
  '단동': 'Standalone',
  '연동': 'Integration',
  '입고전': 'Pre-delivery',
  '검수': 'Inspection',
  '입고': 'Incoming',
  '테스트': 'Test',
  '시운전': 'Commissioning',
  '양산': 'Mass Production',

  // Material terms
  '양극': 'Cathode (+)',
  '음극': 'Anode (−)',
  '분리막': 'Separator',
  '전해액': 'Electrolyte',
  '바인더': 'Binder',
  '도전재': 'Conductive Agent',
  '활물질': 'Active Material',
  '집전체': 'Current Collector',
  '알루미늄': 'Aluminum',
  '구리': 'Copper',
  '슬러리': 'Slurry',
  '용매': 'Solvent',
  '첨가제': 'Additive',
  '양극재': 'Cathode Material',
  '음극재': 'Anode Material',

  // Location terms
  '동': 'Building',
  '라인': 'Line',
  '모듈': 'Module',
  '공장': 'Factory',
  '층': 'Floor',
  '구역': 'Zone',
  '룸': 'Room',

  // General terms
  '기존': 'Existing',
  '폴더구조': 'Folder Structure',
  '사용': 'In Use',
  '관리': 'Management',
  '이력': 'History',
  '변경': 'Change',
  '승인': 'Approval',
  '버전': 'Version',
  '최신': 'Latest',
  '이전': 'Previous',
  '초기': 'Initial',
  '완료': 'Completed',
  '진행중': 'In Progress',
  '대기': 'Waiting',
  '확인': 'Confirm',
  '등록': 'Register',
  '수정': 'Edit / Modify',
  '삭제': 'Delete',
  '추가': 'Add',
  '메인': 'Main',
  '서브': 'Sub',
  '보조': 'Auxiliary',
  '자동': 'Automatic',
  '수동': 'Manual',
  '상부': 'Upper',
  '하부': 'Lower',
  '좌': 'Left',
  '우': 'Right',
  '전면': 'Front',
  '후면': 'Rear',
  '공정': 'Process',
  '제조': 'Manufacturing',
  '품질': 'Quality',
  '생산': 'Production',
  '정비': 'Maintenance',
  '안전': 'Safety',
  '환경': 'Environment',

  // IT and communication terms
  'IT 사양서': 'IT Specification',
  '통신': 'Communication',
  '인터페이스': 'Interface',
  '프로토콜': 'Protocol',
  '데이터': 'Data',
  '수집': 'Collection',
  '모니터링': 'Monitoring',
  '알람': 'Alarm',
  '경보': 'Warning',
  '카운터': 'Counter',
  '스펙': 'Specification',
  '항목': 'Item',
  '태그': 'Tag',
  '신호': 'Signal',
  '입력': 'Input',
  '출력': 'Output',
  '아날로그': 'Analog',
  '디지털': 'Digital',

  // Status and quality terms
  'OK': 'OK',
  'NG': 'NG (Not Good)',
  '정상': 'Normal',
  '비정상': 'Abnormal',
  '고장': 'Fault',
  '경고': 'Warning',
  '정지': 'Stop',
  '운전': 'Running',
  '대기중': 'Standby',
  '준비': 'Ready',
  '가동': 'Operating',
  '비가동': 'Not Operating',
  '수율': 'Yield',

  // Counter Spec column headers
  '대응 불가 사유': 'Reason Not Supported',
  '대응여부': 'Supported',
  '적용여부': 'Applied',
  '적용 여부': 'Applied',
  '작성 방법': 'How to Write',
  '주체': 'Owner',
  '설비명': 'Equipment Name',
  '공정명': 'Process Name',
  '태그명': 'Tag Name',
  '항목명': 'Item Name',
  '단위': 'Unit',
  '데이터 타입': 'Data Type',
  '설명': 'Description',
  '비고': 'Remarks',
  '수집 주기': 'Collection Cycle',
  '저장 주기': 'Storage Cycle',
  '수집 방법': 'Collection Method',
  '수집주기': 'Collection Cycle',
  '트리거': 'Trigger',
  '이벤트': 'Event',
  '배치': 'Batch',
  '실시간': 'Real-time',
  '구분': 'Category',
  '번호': 'Number',
  '명칭': 'Name',
  '규격': 'Standard',
  '수량': 'Quantity',
  '제작사': 'Manufacturer',
  '모델명': 'Model Name',
  '시리얼': 'Serial',

  // Measurement terms
  '온도': 'Temperature',
  '습도': 'Humidity',
  '압력': 'Pressure',
  '속도': 'Speed',
  '두께': 'Thickness',
  '폭': 'Width',
  '길이': 'Length',
  '무게': 'Weight',
  '밀도': 'Density',
  '점도': 'Viscosity',
  '전압': 'Voltage',
  '전류': 'Current',
  '저항': 'Resistance',
  '용량': 'Capacity',
  '출력': 'Output / Power',
  '토크': 'Torque',
  '장력': 'Tension',
  '유량': 'Flow Rate',
  '농도': 'Concentration',
};

const ENGLISH_DICT = {};
for (const [kr, en] of Object.entries(KOREAN_DICT)) {
  ENGLISH_DICT[en.toLowerCase()] = kr;
}

function containsKorean(text) {
  return /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(text);
}

// Greedy longest-match replacement avoids breaking compound Korean terms into partial substrings.
function translateKorean(text) {
  if (!text || !containsKorean(text)) return null;

  let result = text;
  const sortedKeys = Object.keys(KOREAN_DICT).sort((a, b) => b.length - a.length);

  for (const kr of sortedKeys) {
    if (result.includes(kr)) {
      result = result.split(kr).join(KOREAN_DICT[kr]);
    }
  }

  if (result === text) return null;
  return result.trim();
}

function getBilingualLabel(text) {
  if (!containsKorean(text)) return null;

  const exact = KOREAN_DICT[text.replace(/^\d+\.\s*/, '').trim()];
  if (exact) return { original: text, translated: exact, display: `${text} (${exact})` };

  const translated = translateKorean(text);
  if (translated && translated !== text) {
    return { original: text, translated, display: `${text} (${translated})` };
  }
  return null;
}

// Normalize inconsistent site naming (e.g. NND/NnD/N&D -> NND, LnS/LNS -> LNS).
function normalizeEquipmentName(rawName) {
  if (!rawName) return rawName;

  // Strip leading numbering/codes like "01. ", "1.", "C01.2. ", "99. "
  let name = rawName
    .replace(/^C\d+(\.\d+)?\.\s*/i, '')
    .replace(/^\d+\.\s*/, '')
    .replace(/^\((.*)\)$/, '$1')
    .trim();

  const lower = name.toLowerCase().replace(/\s+/g, ' ');

  // NND variants
  if (/^(n&d|nnd|notching)$/i.test(lower)) return 'NND';
  if (/^nnd\s*anode$/i.test(lower)) return 'NND (Anode)';
  if (/^nnd\s*cathode$/i.test(lower)) return 'NND (Cathode)';
  if (/^(n&d\s*rewinder|nnd\s*재와인딩기)$/i.test(lower)) return 'NND Rewinder';

  // LNS variants
  if (/^(l&s|lns|조립\s*lns)$/i.test(lower)) return 'LNS';
  if (/normal\s*type\s*l&s/i.test(lower)) return 'LNS (Normal Type)';
  if (/long\s*type\s*l&s/i.test(lower)) return 'LNS (Long Type)';

  // PKG variants
  if (/^(pkg|조립\s*pkg|package)$/i.test(lower)) return 'PKG';

  // Half Lami variants
  if (/^(half\s*cell\s*lami(nation)?|halfcell\s*lami|half\s*lami)$/i.test(lower)) return 'Half Lami';

  // Stacking Rework variants
  if (/^(stacking\s*rework|re-?stacking|stk\s*재작업기)$/i.test(lower)) return 'Stacking Rework';

  // Electrode Supply Unit variants
  if (/^전극공급부(\s*\(.*\))?$/i.test(lower)) {
    const unitMatch = name.match(/\(([^)]+)\)/);
    return unitMatch ? `Electrode Supply Unit (${translateKorean(unitMatch[1]) || unitMatch[1]})` : 'Electrode Supply Unit';
  }

  // Electrode equipment
  if (/^mixer$/i.test(lower)) return 'Mixer';
  if (/^coater$/i.test(lower)) return 'Coater';
  if (/^(roll\s*press|rp)$/i.test(lower)) return 'Roll Press';
  if (/roll\s*press.*재와인딩기/i.test(lower)) return 'Roll Press / Rewinder';
  if (/^slitter$/i.test(lower)) return 'Slitter';
  if (/^(jumbo\s*roll\s*rewinder|점보롤\s*rewinder)$/i.test(lower)) return 'Jumbo Roll Rewinder';
  if (/^재와인딩기$/i.test(lower)) return 'Rewinder';
  if (/^pancake\s*rewinder$/i.test(lower)) return 'Pancake Rewinder';
  if (/^foil\s*transfer$/i.test(lower)) return 'Foil Transfer';

  // Assembly equipment
  if (/^winder$/i.test(lower)) return 'Winder';
  if (/^(assy|assembly)$/i.test(lower)) return 'Assembly';
  if (/^cess$/i.test(lower)) return 'CESS';
  if (/^lamination$/i.test(lower)) return 'Lamination';
  if (/^folding$/i.test(lower)) return 'Folding';

  // Formation equipment
  if (/^(충방전기|cdc)$/i.test(lower)) return 'CDC';
  if (/^(출하포장기|포장기)$/i.test(lower)) return 'Shipping Packer';
  if (/^(활성화\s*degas|degas)$/i.test(lower)) return 'Degas';
  if (/^(활성화\s*hpcd|hpcd)$/i.test(lower)) return 'HPCD';
  if (/^(활성화\s*jig\s*formation|jig\s*formation|jf)$/i.test(lower)) return 'JF';
  if (/^(활성화\s*selector|selector)$/i.test(lower)) return 'Selector';
  if (/^(활성화\s*eol|eol)$/i.test(lower)) return 'EOL';
  if (/^ocv$/i.test(lower)) return 'OCV';
  if (/^vd$/i.test(lower)) return 'VD';
  if (/^활성화$/i.test(lower)) return 'Formation';
  if (/^활성화\s*cdc,\s*ocv$/i.test(lower)) return 'CDC / OCV';
  if (/^cdc,\s*dcir$/i.test(lower)) return 'CDC / DCIR';
  if (/^pc(\s*type.*)?$/i.test(lower)) return 'PC';
  if (/^plc(\s*type.*)?$/i.test(lower)) return 'PLC';

  // Fallback: translate any Korean in the cleaned name
  const translated = containsKorean(name) ? translateKorean(name) : null;
  return translated || name;
}

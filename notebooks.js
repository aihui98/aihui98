// 새 단어장 등록 방법
// 1. words-hanja.js와 같은 구조의 파일을 만들고 고유한 window 배열 이름을 정합니다.
// 2. 아래 VOCAB_NOTEBOOKS에 영문 소문자, 숫자, 하이픈으로 된 고유 키를 추가합니다.
//    키는 URL에 쓰이며 day-숫자는 예전 N3 링크용으로 남겨 둡니다.
// 3. language가 같으면 한 그룹에 표시됩니다. fields 순서가 버튼과 카드 순서입니다.
//    key는 단어 객체의 속성, label은 버튼 이름, lang은 표기 언어(생략 시 한국어)입니다.
//    type은 term(표제어), reading(발음), meaning(뜻), example(예문), translation(해석) 중 선택합니다.
//    예문과 해석은 하단에 모아 두고, note: true인 항목에 단어의 선택 주석을 표시합니다.
(function () {
  'use strict';
  // 같은 fields 배열을 사용하는 단어장끼리는 가리기 상태도 공유합니다.
  const japaneseFields = [
    {key:'kanji',       label:'한자',      type:'term', lang:'ja'},
    {key:'furigana',    label:'후리가나',  type:'reading', lang:'ja'},
    {key:'meaning',     label:'뜻',        type:'meaning', note:true},
    {key:'example',     label:'예문',      type:'example', lang:'ja'},
    {key:'translation', label:'예문 해석', type:'translation'}
  ];

  window.VOCAB_NOTEBOOKS = {
    n3: {
      language:'일본어', label:'JLPT N3',
      file:'words-n3.js', global:'VOCAB_N3_BATCHES',
      fields:japaneseFields
    },
    n2: {
      language:'일본어', label:'JLPT N2',
      file:'words-n2.js', global:'VOCAB_N2_BATCHES',
      fields:japaneseFields
    },
    hanja: {
      language:'한국 한자', label:'교육용 기초한자',
      file:'words-hanja.js', global:'VOCAB_HANJA_BATCHES',
      fields:[
        {key:'hanja',            label:'한자',                   type:'term'},
        {key:'reading',          label:'한국식 독음',            type:'reading'},
        {key:'meaning',          label:'훈 및 뜻',               type:'meaning', note:true},
        {key:'compounds',        label:'관련 한자어',            type:'example'},
        {key:'compoundMeanings', label:'관련 한자어의 독음 및 뜻', type:'translation'}
      ]
    }
  };

  // 다른 언어 등록 예시 (필요할 때 주석을 풀고 데이터 파일을 추가하세요).
  // window.VOCAB_NOTEBOOKS['zh-basic'] = {
  //   language:'중국어', label:'기초 중국어',
  //   file:'words-zh-basic.js', global:'VOCAB_ZH_BASIC_BATCHES',
  //   fields:[
  //     {key:'simplified', label:'간체자', type:'term', lang:'zh-Hans'},
  //     {key:'pinyin', label:'병음', type:'reading', lang:'zh-Latn'},
  //     {key:'meaning', label:'뜻', type:'meaning', note:true}
  //   ]
  // };
}());

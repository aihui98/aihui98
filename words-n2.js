// JLPT N2 단어 데이터 전용 파일. 현재는 빈 단어장입니다.
// AI에게 N2 단어 목록 TXT와 이 파일을 함께 주고 아래 배열 끝에 묶음을 추가하세요.
// 묶음 형식: { id: "묶음의 고유 이름", source: "원본 TXT 이름", words: [...] }
// 단어 필드: id, kanji, furigana, meaning, example, translation, note,
//            sourceRomaji, sourceMeaning, sourceLine
// 단어 id는 N3와 별개로 1부터 순서대로 이어집니다. 기존 묶음은 보존하세요.
// Day를 직접 나누지 않아도 app.js가 전체 순서대로 30개씩 묶습니다.
window.VOCAB_N2_BATCHES = [];

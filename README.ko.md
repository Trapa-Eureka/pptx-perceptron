# pptx-perceptron

슬라이드 안에서 돌아가는 아주 작은 신경망입니다. 매크로도, 코드도, AI 서버도 없습니다.

![Google Slides에서 ＋를 그리면 plus 상자가 가장 까매지는 모습](docs/demo.gif)

**[브라우저에서 바로 써 보기](https://docs.google.com/presentation/d/1MVK-ct531xdbZ7mcCZcy4Ltui7XAbqFKr9gjRIik8wY/present)**.
Google Slides로 열리며 로그인이나 설치가 필요 없습니다. 방향키 대신 마우스를 쓰세요.

칸을 눌러 `＋`, `×`, `－`, `□` 중 하나를 그리면 네 상자가 점점 어두워집니다. 가장 까만
상자가 답입니다.

[English](README.md)

## 원리

칸을 칠할 때마다 답 상자 위에 반투명한 검은 막이 깔립니다. 막의 진하기는 학습으로
정해진 값이고, 이것이 신경망의 가중치입니다.

막이 겹치면 통과하는 빛이 곱해집니다. 로그로 보면 덧셈입니다. 그래서 프로그램이 슬라이드를
그리는 것이 곧 가중치를 더하는 계산이 됩니다.

```
밝기 = 255 × (1 − a₁) × (1 − a₂) × …
−ln(밝기 / 255) = w₁ + w₂ + …     (w = −ln(1 − a))
```

답은 파일에 적혀 있지 않습니다. 슬라이드에서 **Look inside the AI**를 누르면 숫자 36개를 모두 볼 수
있습니다.

**정말 신경망인가요?** 층이 하나뿐인 가장 작은 신경망, 퍼셉트론입니다. 은닉층은 없습니다.

**그린 그림을 어떻게 기억하나요?** 3×3 칸으로 그릴 수 있는 그림 512가지마다 슬라이드가 한 장씩
있습니다. 칸은 "그 칸만 바뀐 슬라이드"로 가는 링크입니다. 클릭은 어떤 막을 깔지 고를 뿐이고,
답은 막이 겹치면서 나옵니다.

## 파일

| 파일 | 칸 | 쓰는 곳 | 시험 |
| --- | --- | --- | --- |
| [pptx-perceptron-links.pptx](dist/pptx-perceptron-links.pptx) | 3×3 | Google Slides | Google Slides에서 작동 확인 |
| [pptx-perceptron.pptx](dist/pptx-perceptron.pptx) | 5×5 | 데스크톱 PowerPoint | **PowerPoint에서 아직 시험하지 않음** |

5×5 파일은 링크 대신 클릭 애니메이션을 쓰며 슬라이드 한 장에 들어 있습니다. PowerPoint가 있다면
[작동하는지 알려 주세요](https://github.com/Trapa-Eureka/pptx-perceptron/issues).

두 파일 모두 Keynote에서는 작동하지 않습니다. Keynote는 어디를 눌러도 다음 순서로 넘어갑니다.

직접 올려 쓰려면 3×3 파일을 Google Drive에 올리고 Google Slides로 연 뒤 슬라이드 쇼를 시작하세요.

## 얼마나 정확한가

| 파일 | 시험 | 정답 |
| --- | --- | --- |
| 3×3 | 네 모양 | 4개 중 4개 |
| 3×3 | 한 칸 틀린 네 모양 | 36개 중 34개 |
| 5×5 | 학습에 쓰지 않은 그림 2,045개 (최대 3칸 틀림) | 98.8% |

- 3×3에서 틀린 2개는 `＋`와 `－`가 똑같은 그림이 되는 경우라 맞힐 방법이 없습니다.
- 5×5의 수치는 파일로 계산한 값이며 PowerPoint에서 잰 것이 아닙니다.
- 3×3에서는 `－`를 가운데 줄에 그리세요. 윗줄이나 아랫줄에 그리면 `□`라고 답합니다.
- 네 모양이 아닌 그림에도 항상 넷 중 하나로 답합니다.

## 직접 만들기

Node.js 22 이상이 필요합니다.

```sh
git clone https://github.com/Trapa-Eureka/pptx-perceptron.git
cd pptx-perceptron
npm install
npm run check
```

`npm run check`는 5×5와 3×3 모델을 다시 학습하고, 두 파일을 다시 만들어 저장소의 파일과 같은지
비교한 뒤 테스트를 돌립니다. 테스트는 완성된 파일을 열어 사람이 누르듯 링크와 애니메이션을 따라갑니다.

3×3의 모양을 바꾸려면 [src/links-model.mjs](src/links-model.mjs)의 `DRAWINGS`를 고치고
`npm run build`를 실행하세요.

## 관련 프로젝트

- Tom Wildenhain이 2017년에 만든 [PowerPoint 애니메이션 튜링 머신](https://boingboing.net/2017/04/21/nerd-humor-ar-ar.html)
- [pg-checknet](https://github.com/Trapa-Eureka/pg-checknet): Postgres `CHECK` 제약조건 속 작은 신경망
- [cel-checknet](https://github.com/Trapa-Eureka/cel-checknet): Kubernetes와 Protovalidate 규칙 속 작은 신경망

## 라이선스

MIT

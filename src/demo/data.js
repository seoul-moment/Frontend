import cafe from './0.webp'
import street from './1.webp'
import park from './2.webp'
import lunch from './3.webp'
const authors=['산책자','길모퉁이','나무그늘','소소한끼','서울러','하루한강','우리동네','파란하늘']
const photos=[cafe,street,park,lunch]
const q1='지금 조용히 책 읽을 곳은?',q2='카페 대기 줄은 어떤가요?',q3='산책하기 좋은 곳은?'
export const me={memberId:91,nickname:'서울산책',email:'seoul@example.com',zone:'성동구',birthDate:'1999-05-08',gender:'FEMALE'}
export const districts=[
 {name:'성동구',summary:['서울숲 북문 카페는 여유롭고,','연무장길엔 대기 줄이 있어요.'],topics:['조용한 카페','카페 대기 현황','산책 코스'],places:[{name:'서울숲',image:park,keyword:'서울숲'},{name:'연무장길',image:street},{name:'서울숲 북문 카페',image:cafe,keyword:'초록창'},{name:'뚝섬역 근처 식당',image:lunch,keyword:'뚝섬역'}],
 rows:[
 ['15:12','서울숲 북문 앞 초록창 카페에 창가 세 자리가 비어 있어요. 음악도 작아서 책 읽기 좋아요.',0,'카페'],
 ['15:04','연무장길에서 들른 카페 두 곳 모두 밖까지 줄이 늘어섰어요. 방문하실 분들은 참고하세요!',1,'카페'],
 ['14:58','서울숲 은행나무길, 햇살이 좋아서 산책하기 딱 좋아요.',2,'산책'],
 ['14:42','뚝섬역 근처 혼밥하기 좋은 비빔밥집 발견했어요.',3,'맛집'],
 ['14:30','성수역 3번 출구 앞 공사 중이니 돌아가세요.',null,'교통'],
 ['14:17','오늘 저녁 서울숲에서 같이 러닝하실 분 계신가요?',null,'일상'],
 ['14:05','성동구 도서관에서 읽기 모임을 준비하고 있어요.',null,'소식'],
 ['13:55','서울숲 가는 길에 잃어버린 파란 우산 찾습니다.',null,'일상']],
 questions:[[q1,'서울숲 북문 앞 초록창 카페를 추천해요.','15:12에 음악이 작고 창가 자리가 비어 있었다는 글이 올라왔어요. 지금은 자리가 달라졌을 수 있어요.',[0]],[q2,'연무장길 카페에 대기 줄이 있었어요.','15:04에 두 곳 모두 줄이 길었다는 글이 있어요. 북문 쪽에는 조금 더 늦은 시각에 빈자리가 있었다는 소식도 있어요.',[1,0]],[q3,'서울숲 은행나무길은 어때요?','14:58에 햇살이 좋아 걷기 좋았다는 이웃의 글이 있어요.',[2]]]},
 {name:'강남구',summary:['양재천은 산책하기 좋고,','강남역 주변은 차가 밀려요.'],topics:['조용한 카페','교통 상황','산책 코스'],places:[{name:'양재천',image:park},{name:'역삼동 식당',image:lunch,keyword:'역삼동'}],
 rows:[['15:16','양재천 산책로에 햇살이 잘 들어요. 도곡역에서 출발해 걷기 좋은 날이에요.',2,'산책'],['15:08','강남역 사거리 차가 많아서 버스가 조금씩 늦어지고 있어요. 이동할 때 참고하세요.',null,'교통'],['14:59','오늘 점심 역삼동 비빔밥집에서 든든하게 먹었어요.',3,'맛집'],['14:46','주말에 선릉역 근처 사진 모임 같이 하실 분?',null,'일상'],['14:32','코엑스 도서 전시가 시작됐어요.',null,'소식'],['14:20','퇴근길 한강까지 자전거 타고 가요.',null,'일상']],
 questions:[[q1,'최근 강남구 글에서 조용히 책 읽을 곳을 찾지 못했어요.','다른 질문을 해보거나 동네 글을 확인해 보세요.',[]],['강남역 교통 상황은 어떤가요?','강남역 사거리는 혼잡하다는 소식이에요.','15:08에 차량 정체로 버스가 지연됐다는 글이 있어요.',[1]],[q3,'양재천 산책로를 추천해요.','15:16에 도곡역 근처 산책로에 햇살이 좋았다는 글이 올라왔어요.',[0]]]}
]
districts.forEach((d,i)=>{
 d.posts=d.rows.map(([time,content,pic,topic],j)=>({postId:100*(i+1)+j,zoneName:d.name,content,authorNickname:authors[j],residentType:j%2?'VISITOR':'RESIDENT',createdAt:'2026-12-21T'+time+':00+09:00',imageUrls:pic===null?[]:[photos[pic]],thumbnailUrl:photos[pic],imageCount:pic===null?0:1,commentCount:[4,2,5,3,1,2,0,0][j],likeCount:[12,8,15,9,6,3,2,1][j],topic,mine:false}))
 d.questions=d.questions.map(([text,title,detail,refs])=>({text,title,detail,ids:refs.map(n=>d.posts[n].postId)}))
 d.sources=d.posts.slice(0,2).map(p=>p.postId)
})

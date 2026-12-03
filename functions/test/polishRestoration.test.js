const test = require('node:test');
const assert = require('node:assert/strict');
const {buildRestorationPrompt,isRestorationSafe,essayReflection}=require('../lib/polishRestoration');
test('일반 복원과 에세이 3/5 지시·출력 계약을 구분한다',()=>{
 assert.match(buildRestorationPrompt(false,2),/내용을 늘리지 않는 복원형/);
 assert.doesNotMatch(buildRestorationPrompt(false,2),/창작 수준 5 중 3/);
 assert.match(buildRestorationPrompt(true,2),/창작 수준 5 중 3/);
 assert.match(buildRestorationPrompt(true,2),/새 사건·인물·장소/);
 assert.match(buildRestorationPrompt(false,2),/원문 문단 2개/);
});
test('인물 문단도 역할·행동을 보존한 문장 복원을 허용한다',()=>{
 for(const [source,result] of [
 ['아내는 설거지햇고 나는 청소햇음','아내는 설거지를 했고 나는 청소를 했다.'],
 ['남편이 빨래널엇음 나는 설거지함','남편이 빨래를 널었다. 나는 설거지를 했다.'],
 ['팀장께 견적서보냄 회신 아직못받음','팀장에게 견적서를 보냈다. 회신은 아직 받지 못했다.'],
 ['지훈 씨가 청소햇다','지훈 씨가 청소했다.'],
 ])assert.equal(isRestorationSafe(result,source,false),true,source);
});
test('인물·수신자·행동 전환, 수량 변경, 인용 변경과 해요체 변경은 거부한다',()=>{
 for(const [source,result]of[
 ['아내는 설거지했고 나는 청소했다.','아내는 청소했고 나는 설거지했다.'],
 ['팀장께 자료를 보냈다.','팀장이 자료를 보냈다.'],
 ['남편은 청소했다.','아내는 청소했다.'],
 ['지훈 씨가 청소했다.','민수 씨가 청소했다.'],
 ['사과 3개를 샀다.','사과 4개를 샀다.'],
 ['비용은 3?만원이다.','비용은 3만원이다.'],
 ['그는 “아직 몰라”라고 말했다.','그는 “안다”라고 말했다.'],
 ['택시를 탔어요.','택시를 탔습니다.'],
 ])assert.equal(isRestorationSafe(result,source,false),false,source);
});


test('에세이 강은 사실 문장과 성찰을 분리하고 새 개인 경험을 붙이지 않는다',()=>{
 const source='연필이 짧아도 아직 써진다.';
 const base='연필이 짧아도 아직 써진다.';
 const raw=text=>JSON.stringify({paragraphs:[{index:1,text:base,reflection:text}]});
 assert.match(essayReflection(raw('쓰임은 길이로만 재는 것이 아니다.'),0,source,base),/쓰임은/);
 assert.equal(essayReflection(raw('길가에서 연필을 주워 손에 쥐었다.'),0,source,base),'');
 assert.equal(essayReflection(raw('나는 큰 감동을 느꼈다.'),0,source,base),'');
 assert.equal(isRestorationSafe('길가에서 연필을 주웠다.', '연필을 주웠다.',true),false);
});


test('에세이 성찰도 사실 본문의 한다체를 유지한다',()=>{
 const raw=JSON.stringify({paragraphs:[{index:1,text:'빈 쪽이 많았다.',reflection:'여백은 새로운 가능성입니다. 기록은 시간을 이어 줍니다.'}]});
 const result=essayReflection(raw,0,'빈 쪽이 많앗다.','빈 쪽이 많았다.');
 assert.match(result,/가능성이다/);
 assert.match(result,/이어 준다/);
 assert.doesNotMatch(result,/입니다|줍니다/);
});


test('목록에 없는 행동도 인물별 내용 근거가 바뀌면 거부한다',()=>{
 assert.equal(isRestorationSafe('아내가 아이를 때렸다.','아내가 아이를 씻겼음',false),false);
 assert.equal(isRestorationSafe('아내가 책을 읽었고 나는 편지를 썼다.','아내가 책을 읽엇고 나는 편지를 썻음',false),true);
 assert.equal(isRestorationSafe('아내가 편지를 썼고 나는 책을 읽었다.','아내가 책을 읽엇고 나는 편지를 썻음',false),false);
});


test('붙여 쓴 관계명·호칭도 공백 복원 뒤 같은 인물로 대조한다',()=>{
 assert.equal(isRestorationSafe('아내가 아이를 씻겼다.','아내가아이를씻겼음',false),true);
 assert.equal(isRestorationSafe('안나 씨가 열쇠를 줬다.','안나씨가 열쇠를 줫음',false),true);
});


test('친족과 맨이름의 제3자 주체·수신자 및 부탁의 행동 연결을 지킨다',()=>{
 for(const [source,good,bad]of[
 ['언니가 동생한테 선물줌','언니가 동생에게 선물을 줬다.','동생이 언니에게 선물을 줬다.'],
 ['영희가 철수한테 책 빌려줌','영희가 철수에게 책을 빌려줬다.','철수가 영희에게 책을 빌려줬다.'],
 ['아내가 청소했고 나에게 설거지를 부탁했다.','아내가 청소했고 나에게 설거지를 부탁했다.','아내가 설거지했고 나에게 청소를 부탁했다.'],
 ]){
  assert.equal(isRestorationSafe(good,source,false),true,source);
  assert.equal(isRestorationSafe(bad,source,false),false,source);
 }
 assert.equal(isRestorationSafe('영희가 철수에게 책을 줬다.','영희가 철수한테 책 빌려줌',false),false);
});
test('필요·중요를 해요체로 오인하지 않고 명시된 한다체는 보존한다',()=>{
 assert.equal(isRestorationSafe('회의에 참석했다. 자료 보완이 필요하다.','회의 참석함 자료 보완 필요',false),true);
 assert.equal(isRestorationSafe('후속 검토가 중요하다.','후속 검토 중요',false),true);
 assert.equal(isRestorationSafe('시장에 갔습니다.','시장에 갔다.',false),false);
 assert.equal(isRestorationSafe('시장에 갔다.','시장에 갔습니다.',false),false);
});
test('성찰의 형용사·아니다는 정확히 처리하고 모르는 정중 어미는 배제한다',()=>{
 const reflection=text=>essayReflection(JSON.stringify({paragraphs:[{index:1,text:'여백이 남았다.',reflection:text}]}),0,'여백이 남았다.','여백이 남았다.');
 for(const [polite,plain]of [['필요합니다.','필요하다.'],['소중합니다.','소중하다.'],['충분합니다.','충분하다.'],['아닙니다.','아니다.'],['큽니다.','크다.']]) assert.equal(reflection(polite),'\n\n'+plain);
 assert.equal(reflection('유익합니다.'),'');
});

test('전화함 명사형 복원과 주제·목적어 이름의 역할을 대조한다',()=>{
 assert.equal(isRestorationSafe('엄마가 전화했다.','엄마가 전화함',false),true);
 assert.equal(isRestorationSafe('영희는 철수를 도와줬다.','영희는 철수를 도와줌',false),true);
 assert.equal(isRestorationSafe('철수는 영희를 도와줬다.','영희는 철수를 도와줌',false),false);
 const reflection='희망은 가까이 있다.';
 assert.equal(essayReflection(JSON.stringify({paragraphs:[{index:1,reflection}]}),0,'좋았습니다.','좋았습니다.'),'');
});

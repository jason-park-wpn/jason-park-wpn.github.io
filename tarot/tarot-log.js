// Firebase REST requests use Security Rules. No privileged credential belongs here.
const TarotLog = (() => {
  const database = 'projects/wpn-web-54a90/databases/(default)/documents';
  const endpoint = 'https://firestore.googleapis.com/v1/' + database;
  const pending = new WeakSet();
  const enabled = typeof location !== 'undefined' && location.origin === 'https://wpn.kr' && location.pathname.startsWith('/tarot/');

  function consentHTML() {
    if (!enabled) return '';
    return `<div class="privacy">
      <label class="log-consent"><input type="checkbox" name="allowLog" autocomplete="off" aria-describedby="log-note">
      리딩 정보 수집·이용에 동의해요 (선택)</label>
      <p id="log-note">동의하면 카드 공개 시 이름·질문·결과·IP를 7일간 보관해요. 동의하지 않아도 모든 풀이를 볼 수 있어요.</p>
      <details><summary>보관과 삭제 안내</summary>
       <p>WPN은 서비스 이용 현황 확인과 오류 점검을 위해 입력한 이름이나 별명, 질문과 선택지, 카드와 풀이, 접속 IP, 리딩 시각을 Google Firebase에 저장해요. 민감한 정보나 다른 사람의 실명은 입력하지 마세요.</p>
       <p>브라우저가 ipify에 접속해 공인 IP를 확인해요. 이름, 질문, 결과는 ipify에 보내지 않아요.</p>
       <p>저장 후 7일이 지나면 다음 정리 작업에서 삭제해요. 매시간 실행을 예약하며 작업이 지연될 수 있어요. 브라우저에 직접 저장한 기록은 별도로 관리돼요.</p>
      </details>
    </div>`;
  }

  async function request(url, body) {
    const options = {credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer',
      signal:AbortSignal.timeout(8000)};
    if (body) Object.assign(options, {method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body), keepalive:true});
    const response = await fetch(url, options);
    if (!response.ok) throw new Error('Request failed');
    return response.json();
  }

  function formatResult(read, topic, deck, reading) {
    const lines = [topic.name, ...(reading?.overview || [])];
    for (const path of reading?.paths || []) lines.push(path.label, path.body, path.forecast);
    if (reading?.compare) lines.push(reading.compare);
    read.cards.forEach(({id,rev},j) => {
      const card=deck[id], part=reading?.parts[j];
      lines.push(topic.roles[j]+' · '+card.name+' '+(rev?'역방향':'정방향'),
        card.keys[rev], part?.body || card.texts[rev]);
      if (part) lines.push(part.advice);
    });
    return lines.join('\n');
  }

  // Only expired, opaque markers are readable. The database also checks its own clock on delete.
  async function cleanup(batches = 1) {
    const cutoff = new Date(Date.now()-7*86400000-30000).toISOString();
    let removed = 0;
    for (let n=0; n<batches; n++) {
      const rows = await request(endpoint+':runQuery',{structuredQuery:{
        from:[{collectionId:'tarotExpiry'}],
        where:{fieldFilter:{field:{fieldPath:'createdAt'},op:'LESS_THAN_OR_EQUAL',value:{timestampValue:cutoff}}},
        limit:4
      }});
      const writes=[];
      for (const {document} of rows) {
        if (!document) continue;
        const id=document.name.split('/').pop();
        if (!/^[0-9a-f]{32}$/.test(id)) throw new Error('Invalid marker');
        for (const collection of ['tarotLogs','tarotExpiry'])
          writes.push({delete:database+'/'+collection+'/'+id});
      }
      if (!writes.length) break;
      await request(endpoint+':commit',{writes});
      removed+=writes.length/2;
      if (writes.length<8) break;
    }
    return removed;
  }

  const stamp = [{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'}];
  const doc = (id, fields) => ({update:{name:database+'/'+id,fields},
    currentDocument:{exists:false},updateTransforms:stamp});

  async function onResult(read,topic,deck,reading) {
    if (!enabled || !pending.delete(read)) return;
    const {ip} = await request('https://api64.ipify.org?format=json');
    if (typeof ip !== 'string' || !/^[0-9a-fA-F:.]{2,45}$/.test(ip)) throw new Error('IP unavailable');
    const id = crypto.randomUUID().replaceAll('-','');
    const text = value => ({stringValue:value || ''});
    const fields = {
      name:text(read.nickname), question:text(read.question), ip:text(ip),
      topic:text(topic.name), result:text(formatResult(read,topic,deck,reading)),
      consentVersion:text('v1')
    };
    await request(endpoint+':commit',{writes:[
      doc('tarotLogs/'+id,fields), doc('tarotExpiry/'+id,{})
    ]});
    // A public repository's schedule can pause after prolonged inactivity.
    cleanup().catch(()=>{});
  }
  return {consentHTML, allow:read=>pending.add(read), onResult, cleanup};
})();
if (typeof module !== 'undefined') module.exports = TarotLog;

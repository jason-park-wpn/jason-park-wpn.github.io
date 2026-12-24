// Firebase REST requests use Security Rules. No privileged credential belongs here.
const TarotLog = (() => {
  const database = 'projects/wpn-web-54a90/databases/(default)/documents';
  const endpoint = 'https://firestore.googleapis.com/v1/' + database;
  const pending = new WeakMap();
  const enabled = typeof location !== 'undefined' && location.origin === 'https://wpn.kr' && location.pathname.startsWith('/tarot/');

  // Only the dedicated WPN cookie is used. Its original value never goes into a log.
  async function browserCode() {
    if (typeof location === 'undefined' || location.origin !== 'https://wpn.kr'
        || !/^\/(tarot|mbti)\//.test(location.pathname)) return '';
    try {
      const key = '__Host-wpn-visitor';
      const read = async () => typeof cookieStore !== 'undefined'
        ? (await cookieStore.get(key))?.value
        : document.cookie.match(/(?:^|;\s*)__Host-wpn-visitor=([^;]*)/)?.[1];
      let seed = await read();
      if (!/^[a-f0-9]{32}$/.test(seed || '')) {
        const value = crypto.randomUUID().replaceAll('-', '');
        document.cookie = key+'='+value+'; Max-Age=604800; Path=/; Secure; SameSite=Strict';
        seed = await read();
        if (!/^[a-f0-9]{32}$/.test(seed || '')) return '';
      }
      const data = new TextEncoder().encode('wpn.kr/browser/v1/'+seed);
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
      let code = '';
      for (const byte of hash) {
        if (byte >= 234) continue; // 9 equal groups of 26 letters
        code += String.fromCharCode(65 + byte % 26);
        if (code.length === 8) return code;
      }
    } catch { /* Cookie access can be disabled independently of result logging. */ }
    return '';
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

  function formatResult(read, topic, deck, reading, daily) {
    const lines = [topic.name, ...(reading?.overview || [])];
    for (const path of reading?.paths || []) lines.push(path.label, path.body, path.forecast);
    if (reading?.compare) lines.push(reading.compare);
    read.cards.forEach(({id,rev},j) => {
      const card=deck[id], part=reading?.parts[j];
      lines.push(topic.roles[j]+' · '+card.name+' '+(rev?'역방향':'정방향'),
        card.keys[rev], part?.body || daily || card.texts[rev]);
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

  async function onResult(read,topic,deck,reading,daily) {
    if (!enabled || !pending.has(read)) return false;
    const withCode = pending.get(read);
    pending.delete(read);
    const {ip} = await request('https://api64.ipify.org?format=json');
    if (typeof ip !== 'string' || !/^[0-9a-fA-F:.]{2,45}$/.test(ip)) throw new Error('IP unavailable');
    const id = crypto.randomUUID().replaceAll('-','');
    const text = value => ({stringValue:value || ''});
    const fields = {
      name:text(read.nickname), question:text(read.question), ip:text(ip),
      topic:text(topic.name), result:text(formatResult(read,topic,deck,reading,daily)),
      noticeVersion:text('retention-v2')
    };
    const code = withCode ? await browserCode() : '';
    if (code) {
      fields.browserCode = text(code);
      fields.noticeVersion = text('retention-v3');
    }
    await request(endpoint+':commit',{writes:[
      doc('tarotLogs/'+id,fields), doc('tarotExpiry/'+id,{})
    ]});
    // A public repository's schedule can pause after prolonged inactivity.
    cleanup().catch(()=>{});
    return true;
  }
  return {enabled, prepare:(read,withCode=false)=>pending.set(read,withCode), onResult, cleanup, browserCode};
})();
if (typeof module !== 'undefined') module.exports = TarotLog;

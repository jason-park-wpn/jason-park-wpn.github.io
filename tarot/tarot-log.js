// Firebase REST requests use Security Rules. No privileged credential belongs here.
const TarotLog = (() => {
  const database = 'projects/wpn-web-54a90/databases/(default)/documents';
  const endpoint = 'https://firestore.googleapis.com/v1/' + database;
  async function request(url, body) {
    const options = {credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer',
      signal:AbortSignal.timeout(8000)};
    if (body) Object.assign(options, {method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body), keepalive:true});
    const response = await fetch(url, options);
    if (!response.ok) throw new Error('Request failed');
    return response.json();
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

  return {cleanup};
})();
if (typeof module !== "undefined") module.exports = TarotLog;

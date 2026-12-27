// Bound the entire operation, including response body decoding. A late result
// must never replace the traffic or forecasts after the vessel has departed.
export async function withinDeadline(ms,load){
  const controller=new AbortController();
  let timer;
  try{
    const deadline=new Promise((_,reject)=>{
      timer=setTimeout(()=>{
        controller.abort();
        reject(Error('Departure request timed out'));
      },ms);
    });
    return await Promise.race([load(controller.signal),deadline]);
  }finally{
    clearTimeout(timer);
  }
}

// Apply only to ship labels. The AIS fix, identifier and source remain intact.
// Reports may use spaces, punctuation, padded fields or full-width initials.
const operatorMark=/(?:^|[^A-Z0-9])O[. -]*N[. -]*E(?=$|[^A-Z0-9])|OCEAN[ -]*NETWORK[ -]*EXPRESS/i;
export function shipLabel(name,id){
  return typeof name==='string'&&operatorMark.test(name.normalize('NFKC'))?'AIS '+String(id):name;
}

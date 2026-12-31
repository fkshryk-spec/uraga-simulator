// Chart origins are separate from the visual port labels and the actual starts.
// Keep all four behind the existing foreign, civilian-only harbour selector.
export const nzPorts=[
  ['auckland','オークランド港','Auckland',174.815,-36.805],
  ['wellington','ウェリントン港','Wellington',174.830,-41.330],
  ['lyttelton','リトルトン港','Lyttelton',172.790,-43.605],
  ['tauranga','タウランガ港','Tauranga',176.170,-37.620]
].map(([id,ja,en,x,y])=>[id,ja+'・ニュージーランド',en+' · New Zealand',x,y,13,'Pacific/Auckland']);
export const nzSources={
  nzAKL:'https://www.poal.co.nz/sites/default/files/2026-10/Port%20Info%20Handbook%20Oct%2026.pdf',
  nzFX:'https://www.poal.co.nz/customer-centre/forms-and-resources/bravo-ps-to-fergusson-fx',
  nzWLG:'https://www.centreport.co.nz/what-we-do/marine-services/pilotage-information',
  nzWLG2018:'https://www.gw.govt.nz/assets/Documents/2022/10/Wellington-Harbour-Risk-Assessment-March-2018.pdf#page=51',
  nzLYT:'https://www.lpc.co.nz/our-services/marine/',
  nzTRG:'https://www.port-tauranga.co.nz/wp-content/uploads/Port-information-for-Ships-Masters-1.pdf#page=18'
};
export const nzHint=[
  '自由航行・目標なし。各港は独立した海域です。斜線はエリア外。案内線は推定を含みます。実航海には使えません。',
  'Free sailing · no goal. Each port has its own chart. Hatching marks out-of-area water. Tracks include estimates. Not for navigation.'
];

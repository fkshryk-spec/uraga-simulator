export const gl=(ja,en)=>globalThis.document?.documentElement?.lang==='en'?en:ja;
const controls={
 'ゴースト':'Ghost ships','他プレーヤーの表示':'Other players','近くの3隻':'Nearest 3','範囲内の全隻':'All in range',
 '接続する':'Connect','切断する':'Disconnect','自船も表示する':'Share my ship',
 '同じブラウザー内だけで接続':'Connect within this browser only',
 '公開回線では他の参加者と出会います。「自船も表示する」は初期オフです。ブラウザー内だけの接続では船の情報を外部に送りません。どちらも手動で切断するか航海終了まで接続を続けます。自船の表示をオンにするとゲーム内の位置・向き・速度、船型・寸法、倍率、時刻、一時ID、表示名、横付け先の一時IDと係留状況を共有します。実体化した船への通常の接触で航海が終了します。共有がオフでも別タブで航行が続きます。端末が処理を止めた場合は、復帰時に実時間で最大2分の経過を分割して計算します。':'On the public test server you can meet other players. Share my ship is off by default. Local tabs keep ship data within this browser. Both modes stay connected until you disconnect or end your voyage. Share my ship sends your simulated position, heading, speed, hull type and size, time scale, timestamp, temporary ID, alias and rafting status including the other temporary ID. Normal contact with a solid ship ends your voyage. Voyages continue in background tabs even with sharing off. After a suspension, the simulation catches up in steps for up to two minutes of elapsed real time.',
 '表示名':'Display name','匿名':'Anonymous','任意の表示名':'Optional display name','例　urasim_maru1':'e.g. urasim_maru1','適用':'Apply','匿名に戻す':'Go anonymous',
 '使える言葉とルール':'Allowed words and rules',
 "登録語を1〜3語。区切りは半角空白、_ - . ' 。末尾に番号1〜99を付けられます。禁止の組み合わせは使えません。半角20文字まで。実名や連絡先は入力しないでください。":"Choose 1 to 3 words. Separate them with a space, _ - . or an apostrophe. End with 1–99 if you like. Some combinations are blocked. Up to 20 ASCII characters. No real names or contact details.",
 '集合場所と時刻を決める':'Plan a meetup','現実の日本時間で設定します。参加者は同じ海域でコードを読み込み、開始時に接続して自船を表示してください。周辺の参加者以外の船も見えます。':'Use real Japan time (UTC+9). Load the code in the same area, connect and share your ship when ready. Others nearby can also see you.',
 '浦賀水道沖':'Uraga Channel','浦賀港沖':'Off Uraga Harbour','横浜・大さん橋沖':'Off Osanbashi, Yokohama','芝浦ふ頭沖':'Off Shibaura Wharf',
 '集合場所':'Meet at','今の自船位置':'My ship’s current position','集合日時（日本時間）':'Meeting time (JST)',
 '設定':'Set','集合コード':'Meetup code','読み込む':'Load','コピー':'Copy','解除':'Clear',
 '画面で入力　キーボード順 / ABC順':'On-screen keyboard · QWERTY / ABC','キーボード順':'QWERTY','ABC順':'ABC',
 '大文字':'Uppercase','小文字':'Lowercase','1字消す':'Delete','全消し':'Clear','決定':'Done'
};
export const venue=name=>gl(name,controls[name]??name);
export function labelControls(root,signal){
  const items=[];
  for(const el of [root,...root.querySelectorAll('*')]){
    for(const node of el.childNodes){
      if(node.nodeType!==3)continue;
      const ja=node.data.trim();
      if(Object.hasOwn(controls,ja))items.push(()=>{node.data=venue(ja);});
    }
    for(const a of ['aria-label','placeholder']){
      const ja=el.getAttribute(a);
      if(ja&&Object.hasOwn(controls,ja))items.push(()=>el.setAttribute(a,venue(ja)));
    }
  }
  function update(){for(const apply of items)apply();}
  update();window.addEventListener('uraga-language',update,{signal});
}

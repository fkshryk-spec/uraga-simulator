import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validAlias,aliasWords} from '../src/ghost-alias.js';

test('ゴースト船名は任意、承認語の大小文字・区切り・連番をそのまま保持',()=>{
  assert.equal(validAlias(),'');
  for(const alias of ['urasim_maru','urasim_maru1','urasim_maru2','urasim_maru3',
    'jet_stream_maru','jet_stream_maru99','Jet_Stream-Maru7','Blue-Ferry',
    "Sea'Maru", "Kuroshio.Maru-5", "Jet Stream Maru 2",
    'Hamakaze Maru No.2','Daiichi Asakaze Maru','Maru 2','sea_2',
    'Sea_Star7','WAVE','star_Sea','atlantic-pacific_jet']){
    assert.equal(validAlias(alias),alias);
  }
  assert.equal(validAlias('atlantic-pacific_jet1'),''); // 21 chars
});

test('半角の5種類の区切りは語の間と番号の直前のみ、禁止語や数字の分割は不可',()=>{
  for(const sep of [' ','.',"'","-","_"]){
    const alias='Aozora'+sep+'Maru'+sep+'3';
    assert.equal(validAlias(alias),alias);
    for(const v of [sep+'Maru','Maru'+sep,'Maru'+sep+sep+'2',
      'Maru'+sep+'88','FUJI'+sep+'22','Ma'+sep+'ru','na'+sep+'zi',
      'Maru1'+sep+'4','n4'+sep+'Zi']){
      assert.equal(validAlias(v),'',v);
    }
  }
});

test('UI候補は重複なし、各登録語と全2語組み合わせを送受信できる',()=>{
  assert.ok(Object.isFrozen(aliasWords));
  assert.equal(aliasWords.length,new Set(aliasWords).size);
  for(const first of aliasWords){
    assert.match(first,/^[a-z]+$/);
    assert.equal(validAlias(first),first);
    for(const second of aliasWords){
      const alias=first+'_'+second;
      if(alias.length<=20)assert.equal(validAlias(alias),alias);
    }
  }
});

test('非文字列、制御文字、Unicode類似文字、不可視文字、任意の記号は拒否',()=>{
  for(const value of [null,false,0,[],['maru'],new String('maru'),
    {toString(){throw Error('do not coerce');}},'x'.repeat(100000),
    '@urasim_maru',' urasim','urasim ','maru\n','maru\u2028','maru\r','maru\t',
    'maru\0','sea\u200bstar','sea\u202emaru','mаru','ſea','Kai','ｓｅａ','海',
    'sea..maru',"sea''maru",'sea\u00a0maru','sea+maru','<svg>','/maru','maru%00','sea  maru','sea!','sea?','sea’star']){
    assert.equal(validAlias(value),'');
  }
});

test('任意語と置換・連結・分割・不正な連番は匿名へ戻す',()=>{
  for(const value of ['nAzI','n4z1','n-a_z-i','Maru_nazi','n az i','nazi_maru',
    'fuCK','f_u_c_k','FuCkMaru','k1ll','SH1T','s-h-i-t','ku_so','KuSo',
    'm4ru','mAR_u','jetstreammaru','urasimmaru','maru_maru_jet_sea','__sea',
    'sea--wave','sea-_jet','sea-','sea1_wave','1sea','sea_ 2','sea. 2','maru00','maru01',
    'maru0','maru100','maru888','maru14','maru69','maru88','sea55','OcEaN41','shonan47','Tsuki77',
    'Uraga_ReEf49','TUG-PORT17','ship33','marina21','iki11','123','__proto__',
    'maru 1 4','maru-8-8',"mAru'14",'Maru 69','Maru.88','Maru 01',
    'Maru.1.2','Fuji.22',"ShiP'33",'Jet Stream Maru 100',
    'constructor','toString','guest','user123','admin','id900012345']){
    assert.equal(validAlias(value),'',value);
  }
});

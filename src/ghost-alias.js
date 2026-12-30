// A closed vocabulary for optional ship nicknames. Check both sent and
// received strings, including values restored from storage. No free text,
// remote moderation API, or user-provided regular expressions.
//
// Development check: test all one-, two-, and three-word stems without
// separators against the ASCII entries in LDNOOBW en/ja (Shutterstock,
// CC BY 4.0), plus romanized terms. Review suffixes as letter lookalikes.
// https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words
// https://creativecommons.org/licenses/by/4.0/
// This is a separate nautical vocabulary. No external word list is shipped.
// Recheck cross-word and numeric boundaries before extending the vocabulary.
export const aliasWords=Object.freeze(`urasim maru uraga yokohama nagoya tokyo osaka iki nagasaki hakata kaiso hamabe
minato kaigan sora nami kaze tsuki yuki natsu fuyu minami kita yuhi nagi sakura
hama kamome kujira iruka whale dolphin orca seal gull tern turtle ray tuna coral
reef coast ocean icy polar arctic north south east west sea wave tide shore bay
gulf harbor harbour port marina anchor light wind sail ship ferry cruiser cargo
liner skiff boat tug yacht pilot star sky cloud sun moon snow mist azure blue red
green white silver gold gray grey teal amber orange yellow aqua navy island swift
breeze calm sunny clear bright sunset dawn beacon jet stream cruise puffin sand
seagull flipper shibaura sagami tokai chitose atlantic pacific black windy storm
shark spark salt nautica otaru kushiro marine ruby emerald sapphire jade bluefin
trout voyage dream globe lightship lighthouse sailor skipper oceanic narwhal cove
manta box beach drift bird tsubame hayate hikari hakodate tomari shio kumo nori
seaway tokio shonan tatsumi
akane akatsuki unkai hakuto suzume hayabusa hayato hayashio izumi sumire haruka
fuji yoshino yamabuki kaede momiji kaisei shinsei akebono taiyo taiyou taihei
seikai heiwa shiosai akari kaio kaiyo kaiyou kaiei yuugiri asuka nihon nippon
nozomi kibo kibou negai yume tsubasa satoyama daichi daiei daikichi eikou hakko
taiei shinyo daiichi daini daisan daigo daihachi daiju taisei hinode asakaze
hatsukaze hamakaze shiokaze aozora aoshio aoumi minamo nadeshiko hiyori ryusei ruri
nankai nansei junpu naikai ryujin ryuo hiryu hiryo shoryu niji otome hinomaru
katsuo matsu tsuru tai hibiki yorozu chiyoda kisen izu suruga hyuga suzu ginga
wakashio shirokuma asagiri asanagi yuugure midori yamabiko mirai kaguya tokachi
kitakaze enoshima satsuma miyako kuroshio shirasagi shiomaru shima oshima shimakaze
shimanto seto yaeyama kaiji hakuyo no dai kaijin mihama ryoma mariner queen king
herald sailboat amami wakayama yokosuka tsugaru yamato kaisen juno saturn luna
jupiter`.split(/\s+/));
const ghostAliasVocabulary=new Set(aliasWords);

// Specific number codes and endings that can change the reading of an
// otherwise allowed word when digits are interpreted as letters.
const ghostAliasReserved=/(?:14|69|88|an4[17]|a55|f4[69]|t17|p33|na21|ji22|ki[17][17])$/;

export function validAlias(value){
  // Reject rather than trim, truncate or Unicode-normalize a forged alias.
  if(typeof value!=='string'||!value.length||value.length>20)return '';
  const parts=/^([A-Za-z]+(?:[ _.'-][A-Za-z]+){0,2})(?:[ _.'-]?([1-9][0-9]?))?$/.exec(value);
  if(!parts)return '';
  const words=parts[1].toLowerCase().split(/[ _.'-]/);
  if(!words.every(word=>ghostAliasVocabulary.has(word)))return '';
  // Remove separators only AFTER grammar and vocabulary checks. This
  // catches a forbidden suffix even when preceded by a space or period.
  if(parts[2]&&ghostAliasReserved.test(words.join('')+parts[2]))return '';
  return value;
}

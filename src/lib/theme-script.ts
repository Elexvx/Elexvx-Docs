import {
  DEFAULT_SUN_LOCATION,
  SOLAR_THEME_CONFIG,
  THEME_STORAGE_KEY,
  resolveSolarThemeWithConfig,
} from './solar-theme';

export const THEME_INIT_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var fn=${resolveSolarThemeWithConfig.toString()};var loc=${JSON.stringify(DEFAULT_SUN_LOCATION)};var cfg=${JSON.stringify(SOLAR_THEME_CONFIG)};var s=null;try{s=window.localStorage.getItem(k);}catch(e){}var mode=(s==='light'||s==='dark')?s:'auto';var t=mode==='auto'?fn(new Date(),loc,cfg):mode;var l=t==='light';var r=document.documentElement;r.dataset.theme=t;r.dataset.themeMode=mode;r.classList.toggle('dark',!l);r.classList.toggle('light',l);r.style.colorScheme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',l?'#ffffff':'#000000');r.lang=/^\\/en(?:\\/|$)/.test(location.pathname)?'en':'zh-CN';}catch(e){}})();`;

// Some Edge versions identify the console only in the platform field.
// The query switch also works with a desktop user agent.
export const forceCanvas=search=>new URLSearchParams(search).get('canvas')==='1';
export function xboxMode(browser,search){
 return forceCanvas(search)||new URLSearchParams(search).get('compat')==='1'||
  [browser.userAgent,browser.platform,browser.userAgentData?.platform].some(value=>/xbox/i.test(value));
}

// Limit both dimensions, including at startup, on resize and in photo mode.
export function compatibilityScale(width,height,resolution){
 return Math.min(1,1280/width,Math.min(resolution||720,720)/height);
}

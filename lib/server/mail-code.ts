const FONT =
  "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/**
 * The email with the code. Styles sit on the elements because many mail apps drop the rest. The code is
 * one piece of text, spaced with CSS, so it copies as six digits.
 */
export function codeEmail(code: string): { subject: string; text: string; html: string } {
  return {
    subject: `${code} is your Trip Check code`,
    text: `Your Trip Check code is ${code}\n\nIt works once, for 10 minutes. If you didn't ask for it, you can ignore this email.\n`,
    html: `<!doctype html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>Your Trip Check code</title>
<style>
:root { color-scheme: light dark; supported-color-schemes: light dark; }
@media (prefers-color-scheme: dark) {
  .page { background: #060a11 !important; }
  .card { background: #131d30 !important; border-color: #2b3750 !important; }
  .ink { color: #f1f5fb !important; }
  .mute { color: #b9c5d8 !important; }
  .teal { color: #47d7cc !important; }
  .code { background: #1b2639 !important; border-color: #2b3750 !important; color: #f1f5fb !important; }
}
</style>
</head>
<body class="page" style="margin:0;padding:0;background:#dfe9f6">
<div style="display:none;max-height:0;overflow:hidden">It works once, for 10 minutes.</div>
<table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" style="background:#dfe9f6">
<tr><td align="center" style="padding:28px 14px">
<table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#fbfdff;border:1px solid #ffffff;border-radius:26px">
<tr><td style="padding:26px 22px;${FONT}">
<p class="teal" style="margin:0 0 18px;font-size:15px;font-weight:600;color:#08787a">Trip Check</p>
<h1 class="ink" style="margin:0 0 16px;font-size:25px;line-height:1.15;letter-spacing:-.02em;font-weight:600;color:#0b1524">Your sign-in code</h1>
<p class="code" style="margin:0 0 16px;padding:16px 0 16px .22em;text-align:center;font-size:36px;line-height:1.2;font-weight:600;letter-spacing:.22em;background:#eef4fb;border:1px solid #dbe4ef;border-radius:16px;color:#0b1524;-webkit-user-select:all;user-select:all">${code}</p>
<p class="mute" style="margin:0;font-size:15px;line-height:1.45;color:#3f4d62">It works once, for 10 minutes. If you didn't ask for it, you can ignore this email.</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`,
  };
}

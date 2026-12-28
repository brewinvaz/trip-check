import { Resend } from "resend";

/** Emails a sign-in code. False when it didn't go out. */
export async function sendCode(email: string, code: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!key || !from) {
    if (process.env.NODE_ENV === "production") {
      console.error("mail: RESEND_API_KEY or EMAIL_FROM is not set");
      return false;
    }
    console.log(`Sign-in code for ${email}: ${code}`);
    return true;
  }
  try {
    const { error } = await new Resend(key).emails.send({
      from,
      to: email,
      subject: `${code} is your Trip Check code`,
      text: `Your Trip Check code is ${code}\n\nIt works once, for 10 minutes. If you didn't ask for it, you can ignore this email.`,
    });
    // The name of the error only: its message can repeat the address.
    if (error) console.error("mail:", error.name);
    return !error;
  } catch (error) {
    console.error("mail:", error instanceof Error ? error.name : "failed");
    return false;
  }
}

// Authenticate configuration: Google sign-in now, email magic link next.
// Accounts link by verified email.

import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins";

import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { sendEmail } from "@/lib/email";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
    usePlural: true,
  }),
  advanced: {
    database: {
      generateId: "uuid",
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  plugins: [
    magicLink({
      // Email the sign-in link; valid five minutes, single use.
      sendMagicLink: async ({ email, url }) => {
        await sendEmail({
          to: email,
          subject: "Sign in to Extended Family Dinner",
          text: `Use this link to sign in:\n\n${url}\n\nIt expires in five minutes. If you did not request it, ignore this email.`,
          html: `
                <div style="font-family: system-ui, sans-serif; color: #431407; max-width: 480px; margin: 0 auto; padding: 24px;">
                <h1 style="font-size: 20px;">Sign in to Extended Family Dinner</h1>
                <p>Tap the button below to sign in. The link expires in five minutes.</p>
                <p style="margin: 24px 0;">
                    <a href="${url}" style="display: inline-block; background: #9a3412; color: #fff7ed; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">Continue to Extended Family Dinner</a>
                </p>
                <p style="font-size: 14px; color: #7c2d12;">If you did not request this, ignore this email.</p>
                </div>
            `,
        });
      },
    }),
    nextCookies(),
  ],
});

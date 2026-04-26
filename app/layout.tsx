import type { Metadata } from "next";
import {
  ClerkProvider,
  SignInButton,
  SignUpButton,
  Show,
  UserButton,
} from "@clerk/nextjs";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gemini Transcribe — AI Audio Transcription",
  description:
    "Upload audio files and get instant AI-powered transcriptions using Google Gemini. Secure, fast, and accurate.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ClerkProvider>
          <header className="header">
            <div className="header-inner">
              <div className="logo-area">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5v-9l7 4.5-7 4.5z"
                    fill="url(#logo-gradient)"
                  />
                  <defs>
                    <linearGradient
                      id="logo-gradient"
                      x1="2"
                      y1="2"
                      x2="22"
                      y2="22"
                    >
                      <stop stopColor="#8b5cf6" />
                      <stop offset="1" stopColor="#06b6d4" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="logo-text">Gemini Transcribe</span>
              </div>
              <nav className="header-nav">
                <Show when="signed-out">
                  <SignInButton>
                    <button className="btn btn-ghost" id="sign-in-btn">
                      Sign In
                    </button>
                  </SignInButton>
                  <SignUpButton>
                    <button className="btn btn-primary" id="sign-up-btn">
                      Sign Up
                    </button>
                  </SignUpButton>
                </Show>
                <Show when="signed-in">
                  <UserButton
                    appearance={{
                      elements: {
                        avatarBox: "user-avatar-box",
                      },
                    }}
                  />
                </Show>
              </nav>
            </div>
          </header>
          <main className="main-content">{children}</main>
        </ClerkProvider>
      </body>
    </html>
  );
}

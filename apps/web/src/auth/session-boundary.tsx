"use client";
import {useCallback,useState,type ReactNode} from "react";
import {SessionSync} from "./session-sync";
import {agencyAccessMessages} from "../i18n/agency-access";
import {authMessages} from "../i18n/auth";
import type {Locale} from "../i18n/locales";

export function SessionBoundary({locale,children}:{locale:Locale;children:ReactNode}){
  const [signedOut,setSignedOut]=useState(false);
  const clear=useCallback(()=>setSignedOut(true),[]);
  if(signedOut)return <main>
    <h1 role="status">{agencyAccessMessages(locale).states["signed-out"].title}</h1>
    <a href={`/${locale}/sign-in`}>{authMessages(locale).login}</a>
  </main>;
  return <><SessionSync onSignedOut={clear}/>{children}</>;
}

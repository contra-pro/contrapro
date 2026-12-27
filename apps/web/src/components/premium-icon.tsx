const paths={
 settings:"M4 6h10m4 0h2M14 4v4M4 12h2m4 0h10M6 10v4M4 18h10m4 0h2M14 16v4",
 users:"M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21v-2c0-5 14-5 14 0v2M16 3a4 4 0 0 1 0 8M18 15q4 1 4 4v2",
 car:"M3 11l2-6h14l2 6v7H3zM3 11h18M6 15h2m8 0h2M5 18v2m14-2v2",
 search:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6",
 add:"M12 5v14M5 12h14",left:"m14 6-6 6 6 6",right:"m10 6 6 6-6 6",
 bell:"M5 10a7 7 0 0 1 14 0l2 7H3zM10 20q2 2 4 0",
 home:"M4 21V5l10-3v19M2 21h20M14 9h6v12M8 8h2M8 12h2M8 16h2",
 key:"M14 14a6 6 0 1 0-4-4l-8 8v3h4v-3h3v-3h3zM16 7h.1",
 out:"M4 20 20 4M7 4h13v13",back:"M20 4 4 20M4 7v13h13",
 pen:"M3 21l4-1L21 6l-3-3L4 17zM15 6l3 3M13 21h8",
 wallet:"M20 8V5H4v15h16v-4M4 8h17v8h-6a3 3 0 0 1 0-6h6m-6 3h1",
 down:"m6 9 6 6 6-6",date:"M3 5h18v16H3zM3 10h18M7 3v4m10-4v4",
 help:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.1",
};
export function PremiumIcon({n}:{n:keyof typeof paths}){return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[n]}/></svg>}

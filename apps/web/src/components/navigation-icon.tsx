const paths=[
 "M3 4h7v6H3zM14 4h7v10h-7zM3 14h7v6H3zM14 18h7v2h-7z",
 "M5 21V3h10l4 4v14H5ZM14 3v5h5M9 12h6M9 16h4",
 "M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 21v-2c0-6 16-6 16 0v2M19 5v6m-3-3h6",
 "M3 11l2-6h14l2 6v7H3zM3 11h18M6 14.5h2m8 0h2M5 18v2m14-2v2",
 "M4 3h16v18H4zM4 9h16M10 9v12",
 "M3 5h18v14H3zM3 6l9 7 9-7",
 "M3 4h18v4H3zM5 8v12h14V8M10 12h4",
 "M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M9 4a2 2 0 1 0 0 4 2 2 0 1 0 0-4M15 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4M9 16a2 2 0 1 0 0 4 2 2 0 1 0 0-4",
 "M4 21V5l10-3v19M2 21h20M14 9h6v12M8 8h2M8 12h2M8 16h2",
 "M3 8h18l-5-5M21 16H3l5 5",
 "M4 12h16M12 4v16",
 "M4 4h16v16H4zM4 9h16M4 14h16M10 9v11",
 "M3 5h18v14H3zM3 10h18M7 15h3",
 "M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21v-2c0-5 14-5 14 0v2M16 3a4 4 0 0 1 0 8M18 15q4 1 4 4v2",
 "M4 16 16 4l4 4L8 20H4zM13 7l4 4",
 "M3 5h18v14H3zM9 5v14M15 9l-3 3 3 3",
 "M4 6h16M4 12h16M4 18h16",
 "M6 6l12 12M6 18 18 6",
 "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z",
 "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
 "M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5"
];
export function NavigationIcon({index=0}:{index?:number}){
 return <svg className="navigation-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[index]??paths[0]}/></svg>;
}

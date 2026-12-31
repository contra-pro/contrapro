const paths={
  plus:"M12 5v14M5 12h14",
  search:"M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6",
  reset:"M3 4v6h6M3 10a9 9 0 1 1 1 7",
  person:"M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2",
  car:"M3 11l2-6h14l2 6M3 11h18v7H3zM5 18v2m14-2v2M6 14h2m8 0h2",
  card:"M3 5H21V19H3ZM3 10H21M7 15H10",
  calendar:"M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7",
  file:"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6M8 13h8M8 17h5",
  download:"M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4",
  eye:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  check:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M7 12l3 3 7-7",
  refresh:"M21 10a9 9 0 0 0-15-5L3 8m0-6v6h6M3 14a9 9 0 0 0 15 5l3-3m0 6v-6h-6",
  share:"M2 11 22 2l-8 20-3-9-9-2ZM11 13 22 2",
  stop:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M6 6l12 12",
  lock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
  clock:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2"
};
export function ActionIcon({name}:{name:keyof typeof paths}){
  return <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}

// Executable offline reference of the relevant public Studio transformation.
// Sources reviewed 2026-11-29 (hosted deployment version is not established):
// https://raw.githubusercontent.com/supabase/supabase/master/apps/studio/lib/sql-event-parser.ts
// https://raw.githubusercontent.com/supabase/supabase/master/apps/studio/components/interfaces/SQLEditor/SQLEditor.utils.ts
// Extracted algorithm only: TS annotations/imports removed, telemetry enum represented by strings.
// No browser, HTTP, database or upstream code execution. Not a claim of live reproduction.
export function tableEvents(sql){
 sql=sql.replace(/(\$[a-zA-Z0-9_]*\$)[\s\S]*?\1/g,'$1$1').replace(/--.*?$/gm,'').replace(/\/\*[\s\S]*?\*\//g,'');
 const tokens=sql.match(/'([^']|'')*'|"([^"]|"")*"|\$[a-zA-Z0-9_]*\$[\s\S]*?\$[a-zA-Z0-9_]*\$|;|[^'"$;]+/g)||[],parts=[];let current='';
 for(const token of tokens){if(token===';'){if(current.trim())parts.push(current.trim());current='';}else current+=token;}if(current.trim())parts.push(current.trim());
 const ident='(?<schema>(?:"[^\"]+"|[\\w]+)\\.)?(?<table>(?:"(?:[^\"]|\"\")+"|`(?:[^`]|``)+`|[\\w]+))';
 const patterns=[['create',new RegExp('CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?'+ident,'i')],['create',new RegExp('CREATE\\s+TEMP(?:ORARY)?\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?'+ident,'i')],['create',new RegExp('CREATE\\s+UNLOGGED\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?'+ident,'i')],['create',new RegExp('SELECT\\s+.*?\\s+INTO\\s+'+ident,'is')],['insert',new RegExp('INSERT\\s+INTO\\s+'+ident,'i')],['insert',new RegExp('COPY\\s+'+ident+'\\s+FROM','i')],['rls',new RegExp('ALTER\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?(?:ONLY\\s+)?'+ident+'.*?ENABLE\\s+ROW\\s+LEVEL\\s+SECURITY','i')],['rls',new RegExp('ALTER\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?(?:ONLY\\s+)?'+ident+'.*?ENABLE\\s+RLS','i')]];
 const clean=x=>x?.replace(/["`']/g,'').replace(/\.$/,'');const seen=new Set(),events=[];
 for(const part of parts){for(const[type,pattern]of patterns){const match=part.match(pattern);if(match?.groups){const event={type,schema:clean(match.groups.schema),tableName:clean(match.groups.table)},key=`${type}:${event.schema||''}:${event.tableName||''}`;if(!seen.has(key)){seen.add(key);events.push(event);}break;}}}return events;
}
export function missingRls(sql){const events=tableEvents(sql),key=e=>`${e.schema??''}.${e.tableName}`,enabled=new Set(events.filter(e=>e.type==='rls'&&e.tableName).map(key));return events.filter(e=>e.type==='create'&&e.tableName&&!enabled.has(key(e))).map(({schema,tableName})=>({schema,tableName}));}
export function appendRls(sql,tables){if(!tables.length)return sql;const quote=id=>/^[a-z_][a-z0-9_]*$/.test(id)?id:`"${id.replace(/"/g,'""')}"`;const additions=tables.map(({schema,tableName})=>`ALTER TABLE ${schema?quote(schema)+'.':''}${quote(tableName)} ENABLE ROW LEVEL SECURITY;`).join('\n'),trimmed=sql.replace(/\s+$/,''),separator=trimmed.endsWith(';')?'\n\n':/--[^\r\n]*$/.test(trimmed)?'\n;\n\n':';\n\n';return `${trimmed}${separator}-- Added by Supabase: enable Row Level Security on newly created tables\n${additions}\n`;}

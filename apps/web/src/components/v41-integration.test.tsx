import {afterEach,expect,it,vi} from 'vitest';import {renderToStaticMarkup} from 'react-dom/server';import {OperationalDashboard} from './operational-dashboard';import {ShellFrame} from './shell-frame';import type {Overview} from './operational-model';import {GET} from '../app/api/notifications/route';import {getAgencyContext} from '../server/agency-access';import {operationalDashboard} from '../server/operational-dashboard';
import {AreaShell} from './area-shell';
vi.mock('server-only',()=>({}));vi.mock('../server/agency-access',()=>({getAgencyContext:vi.fn()}));vi.mock('../server/operational-dashboard',()=>({operationalDashboard:vi.fn()}));vi.mock('../server/dashboard-time',()=>({dashboardTime:async()=>Date.parse('2026-11-26T09:00:00Z')}));
const data:Overview={rentals:{status:'ready',groups:{active:[],pickups:[],returns:[],drafts:[],activity:[]}},signing:{status:'unavailable'},delivery:{status:'restricted'},sheets:{status:'error'}};
afterEach(()=>vi.resetAllMocks());
it('replaces all client shell state when agency or canonical user changes',()=>{const view=(agencyScope:string)=>AreaShell({locale:'fr',area:'agency',agencyScope});expect(view('agency-a:user-a').key).not.toBe(view('agency-b:user-a').key);expect(view('agency-a:user-a').key).not.toBe(view('agency-a:user-b').key);});
it.each(['fr','ar'] as const)('%s: places priorities before five analytics and real recent work',locale=>{const html=renderToStaticMarkup(<OperationalDashboard locale={locale} data={data} at={Date.parse('2026-11-26T09:00:00Z')} rentals={{items:[],total:0}}/>);expect(html.indexOf('id="operations-title"')).toBeLessThan(html.indexOf('op-visuals'));expect(html.match(/class="op-panel(?: |")/g)).toHaveLength(6);expect(html).toContain('v41-recent-grid');expect(html).toContain(`/${locale}/app/rentals`);expect(html).not.toContain('Nora Exemple');expect(html).not.toContain('awaiting_client');});
it.each(['fr','ar'] as const)('%s: renders accessible presentation controls without simulated identity',locale=>{const html=renderToStaticMarkup(<ShellFrame locale={locale} area="agency" header={<span>Header</span>} navigation={<nav>Navigation</nav>}><p>Content</p></ShellFrame>);expect(html).toContain('aria-controls="agency-sidebar"');expect(html).toContain('data-theme="light"');expect(html).toContain('id="main"');expect(html).not.toContain('Synthetic');});
it.each(['signed-out','mismatch'])('notification endpoint rejects %s before reads',async mode=>{vi.mocked(getAgencyContext).mockResolvedValue(mode==='signed-out'?{access:{status:'signed-out'},canonical:null,choices:[]}:{access:{status:'authorized',agencyId:'a',userId:'u',membershipId:'m',agencyName:'Name'},canonical:{userId:'other',subject:'s',expiresAt:9999999999},choices:[]});const response=await GET();expect(response.status).toBe(403);expect(operationalDashboard).not.toHaveBeenCalled();});
it('notifications use canonical agency scope and private no-store response',async()=>{vi.mocked(getAgencyContext).mockResolvedValue({access:{status:'authorized',agencyId:'a',userId:'u',membershipId:'m',agencyName:'Name'},canonical:{userId:'u',subject:'s',expiresAt:9999999999},choices:[]});vi.mocked(operationalDashboard).mockResolvedValue(data);const response=await GET();expect(response.status).toBe(200);expect(response.headers.get('Cache-Control')).toBe('private, no-store');expect(operationalDashboard).toHaveBeenCalledWith('a',Date.parse('2026-11-26T09:00:00Z'));});
it.each(['fr','ar'] as const)('first rental guide requires confirmed empty fleet and rentals %s',locale=>{
  const fleet={total:0,maintenance:0,available:0,rented:0,reserved:0,overdue:0};
  const props={locale,data,at:Date.now(),fleet,rentals:{items:[],total:0}};
  const label=locale==='ar'?'أول عقد كراء':'Votre première location';
  expect(renderToStaticMarkup(<OperationalDashboard {...props}/>)).toContain(label);
  expect(renderToStaticMarkup(<OperationalDashboard {...props} unavailable/>)).not.toContain(label);
  expect(renderToStaticMarkup(<OperationalDashboard {...props} fleet={null}/>)).not.toContain(label);
  expect(renderToStaticMarkup(<OperationalDashboard {...props} rentals={{items:[],total:1}}/>)).not.toContain(label);
});
it('isolates the two MAD totals within their own Arabic labels',()=>{
  const html=renderToStaticMarkup(<OperationalDashboard locale="ar" data={data} at={Date.now()} collections={{paid:2,partial:0,unpaid:0,receivedMinor:"120000",dueMinor:"0"}}/>);
  expect(html).toMatch(/<div>المحصّل<strong><bdi dir="ltr">1\s?200,00 MAD<\/bdi><\/strong><\/div>/);
  expect(html).toContain('<div>المتبقي<strong><bdi dir="ltr">0,00 MAD</bdi></strong></div>');
});

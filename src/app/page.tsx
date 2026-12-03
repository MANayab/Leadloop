import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarClock,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Filter,
  LayoutDashboard,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";

const leads = [
  { initials: "AK", name: "Aarav Kumar", detail: "Website redesign · 2 hours ago", source: "WhatsApp", status: "Follow-up due", tone: "amber", amount: "₹24,000" },
  { initials: "PS", name: "Priya Sharma", detail: "Social media package · Yesterday", source: "Instagram", status: "Qualified", tone: "violet", amount: "₹18,500" },
  { initials: "RM", name: "Rahul Mehta", detail: "Monthly SEO · Yesterday", source: "Referral", status: "New lead", tone: "blue", amount: "₹32,000" },
  { initials: "SN", name: "Sneha Nair", detail: "Brand identity · 2 days ago", source: "Website", status: "Proposal sent", tone: "green", amount: "₹42,000" },
];

const pipeline = [
  { label: "New", count: 12, width: "w-[72%]", color: "bg-sky-500" },
  { label: "Contacted", count: 8, width: "w-[54%]", color: "bg-violet-500" },
  { label: "Qualified", count: 6, width: "w-[40%]", color: "bg-amber-500" },
  { label: "Won", count: 4, width: "w-[27%]", color: "bg-emerald-500" },
];

function MetricCard({
  label,
  value,
  change,
  detail,
  icon: Icon,
  positive = true,
}: {
  label: string;
  value: string;
  change: string;
  detail: string;
  icon: typeof Users;
  positive?: boolean;
}) {
  return (
    <article className="metric-card">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="metric-icon"><Icon size={17} /></span>
      </div>
      <div className="mt-4 flex items-end justify-between gap-2">
        <p className="text-[2rem] font-semibold tracking-tight text-slate-950">{value}</p>
        <span className={positive ? "metric-change positive" : "metric-change neutral"}>
          {positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
          {change}
        </span>
      </div>
      <p className="mt-1 text-xs text-slate-400">{detail}</p>
    </article>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Leadloop home">
          <span className="brand-mark"><span /></span>
          <span>leadloop</span>
        </a>
        <div className="workspace-switch">
          <div className="workspace-avatar">S</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800">Studio North</p>
            <p className="text-xs text-slate-400">Demo workspace</p>
          </div>
          <ChevronDown size={15} className="text-slate-400" />
        </div>
        <p className="nav-label">WORKSPACE</p>
        <nav className="space-y-1" aria-label="Main navigation">
          <a className="nav-link active" href="#"><LayoutDashboard size={17} /> Overview</a>
          <a className="nav-link" href="#leads"><Users size={17} /> Leads <span className="nav-count">24</span></a>
          <a className="nav-link" href="#follow-ups"><CalendarClock size={17} /> Follow-ups <span className="nav-dot" /></a>
          <a className="nav-link" href="#pipeline"><Wallet size={17} /> Pipeline</a>
          <a className="nav-link" href="#messages"><MessageCircle size={17} /> Conversations</a>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700"><Sparkles size={15} /> Keep momentum</div>
            <p className="mt-2 text-xs leading-5 text-slate-500">A quick follow-up today can turn an open enquiry into your next customer.</p>
            <a href="#follow-ups" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">View follow-ups <ArrowRight size={13} /></a>
          </div>
          <a className="nav-link" href="#settings"><Settings2 size={17} /> Settings</a>
          <div className="profile-row">
            <div className="profile-avatar">MN</div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">Workspace owner</p><p className="text-xs text-slate-400">Free plan · Demo</p></div>
            <MoreHorizontal size={18} className="text-slate-400" />
          </div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="flex items-center gap-2 text-sm text-slate-400"><span>Workspace</span><span>/</span><span className="font-semibold text-slate-700">Overview</span></div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 sm:inline-flex">Product preview</span>
            <button className="icon-button" aria-label="Search"><Search size={17} /></button>
            <button className="icon-button relative" aria-label="Notifications"><Bell size={17} /><span className="notification-dot" /></button>
            <div className="profile-avatar small">MN</div>
          </div>
        </header>

        <div className="content-wrap">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-indigo-600">Thursday, December 4, 2026</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Good morning.</h1>
              <p className="mt-2 text-sm text-slate-500">Here&apos;s what&apos;s happening with your business today.</p>
            </div>
            <button className="primary-button"><Plus size={16} /> Add a lead</button>
          </div>

          <div className="demo-banner mt-7">
            <span className="demo-banner-icon"><Sparkles size={16} /></span>
            <p><strong>Preview workspace</strong> — Sample data only. Your real leads and conversations are not connected yet.</p>
            <button aria-label="Dismiss preview notice"><Check size={15} /></button>
          </div>

          <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Business metrics">
            <MetricCard label="Open leads" value="24" change="+12.5%" detail="vs. previous 30 days" icon={Users} />
            <MetricCard label="Follow-ups due" value="07" change="3 overdue" detail="Needs your attention" icon={Clock3} positive={false} />
            <MetricCard label="Pipeline value" value="₹1.84L" change="+8.2%" detail="Across active opportunities" icon={Wallet} />
            <MetricCard label="Won this month" value="08" change="+2" detail="vs. previous month" icon={Check} />
          </section>

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,0.85fr)]">
            <section className="panel-card" id="leads">
              <div className="panel-heading">
                <div><h2>Recent leads</h2><p>Your latest enquiries in one place</p></div>
                <button className="secondary-button"><Filter size={14} /> Filter</button>
              </div>
              <div className="overflow-x-auto">
                <table className="lead-table">
                  <thead><tr><th>CONTACT</th><th>SOURCE</th><th>STATUS</th><th>EST. VALUE</th><th><span className="sr-only">Actions</span></th></tr></thead>
                  <tbody>
                    {leads.map((lead) => (
                      <tr key={lead.name}>
                        <td><div className="flex min-w-[190px] items-center gap-3"><span className={`lead-avatar ${lead.tone}`}>{lead.initials}</span><span><strong className="block text-sm font-semibold text-slate-800">{lead.name}</strong><span className="mt-1 block text-xs text-slate-400">{lead.detail}</span></span></div></td>
                        <td><span className="text-sm text-slate-500">{lead.source}</span></td>
                        <td><span className={`status-pill ${lead.tone}`}>{lead.status}</span></td>
                        <td><span className="text-sm font-semibold text-slate-700">{lead.amount}</span></td>
                        <td><button className="icon-button subtle" aria-label={`More actions for ${lead.name}`}><MoreHorizontal size={17} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <a href="#all-leads" className="panel-footer">View all leads <ArrowRight size={14} /></a>
            </section>

            <section className="panel-card" id="pipeline">
              <div className="panel-heading"><div><h2>Lead pipeline</h2><p>Where opportunities stand</p></div><button className="icon-button subtle" aria-label="Pipeline help"><CircleHelp size={17} /></button></div>
              <div className="px-5 pb-5">
                <div className="mb-5 rounded-xl bg-slate-50 p-4"><p className="text-xs font-medium text-slate-500">Total active opportunities</p><p className="mt-1 text-2xl font-semibold tracking-tight">₹1,84,500</p><p className="mt-1 text-xs text-emerald-600">Healthy momentum this month</p></div>
                <div className="space-y-5">
                  {pipeline.map((stage) => <div key={stage.label}><div className="mb-2 flex items-center justify-between text-sm"><span className="font-medium text-slate-600">{stage.label}</span><span className="font-semibold text-slate-800">{stage.count}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${stage.color} ${stage.width}`} /></div></div>)}
                </div>
              </div>
              <a href="#pipeline-details" className="panel-footer">Explore pipeline <ArrowRight size={14} /></a>
            </section>
          </div>

          <section className="panel-card mt-6" id="follow-ups">
            <div className="panel-heading"><div><h2>Today&apos;s follow-ups</h2><p>Small actions that keep deals moving</p></div><a href="#all-follow-ups" className="text-sm font-semibold text-indigo-600">See schedule <ArrowRight size={14} className="inline" /></a></div>
            <div className="followup-row"><span className="followup-time">10:30 AM</span><span className="followup-marker amber"><Clock3 size={15} /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">Call Aarav Kumar</p><p className="mt-1 text-xs text-slate-400">Discuss the website redesign quotation</p></div><span className="hidden rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 sm:inline-flex">Due today</span><button className="secondary-button compact">Mark done</button></div>
            <div className="followup-row"><span className="followup-time">02:00 PM</span><span className="followup-marker violet"><MessageCircle size={15} /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">Message Priya Sharma</p><p className="mt-1 text-xs text-slate-400">Check feedback on the social media proposal</p></div><span className="hidden rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700 sm:inline-flex">WhatsApp</span><button className="secondary-button compact">Open</button></div>
          </section>

          <footer className="py-8 text-center text-xs text-slate-400">Leadloop preview · Built to keep every opportunity moving.</footer>
        </div>
      </section>
    </main>
  );
}

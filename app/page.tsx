'use client'

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { uploadAndTrainDocument, getDocuments, deleteDocuments } from '@/lib/ragKnowledgeBase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  FiCalendar, FiClock, FiCheck, FiPlus, FiUpload, FiSettings,
  FiBarChart2, FiHome, FiTrash2, FiAlertTriangle, FiTarget,
  FiTrendingUp, FiRefreshCw, FiX, FiBookOpen, FiBriefcase,
  FiFile, FiCheckCircle, FiLoader, FiInfo, FiStar,
  FiArrowRight, FiZap, FiMenu
} from 'react-icons/fi'

// ============================
// CONSTANTS
// ============================

const RAG_ID = '69994bb43dc9e9e52826ae2c'

const AGENT_IDS = {
  PLANNING_COORDINATOR: '69994c4437b6d94b64a41b31',
  DEADLINE_EXTRACTION: '69994c2b989b4f2ac3c26c40',
  PRIORITY_ANALYSIS: '69994c2cf67b8495c7543b12',
  SCHEDULE_BUILDER: '69994c2df43190cdde8495d0',
  PROGRESS_TRACKER: '69994c2dcfb4f05aa49ea828',
}

const AGENTS_INFO = [
  { id: AGENT_IDS.PLANNING_COORDINATOR, name: 'Planning Coordinator', role: 'Orchestrates the full planning pipeline' },
  { id: AGENT_IDS.DEADLINE_EXTRACTION, name: 'Deadline Extraction', role: 'Extracts deadlines from syllabi/emails' },
  { id: AGENT_IDS.PRIORITY_ANALYSIS, name: 'Priority Analysis', role: 'Scores and prioritizes tasks' },
  { id: AGENT_IDS.SCHEDULE_BUILDER, name: 'Schedule Builder', role: 'Creates optimized study blocks' },
  { id: AGENT_IDS.PROGRESS_TRACKER, name: 'Progress Tracker', role: 'Analyzes study patterns' },
]

const SAMPLE_TASKS: TaskItem[] = [
  { id: 's1', name: 'CS 301 Final Project', category: 'Academic', dueDate: '2026-03-05', estimatedHours: 12, description: 'Build a distributed systems prototype', completed: false, priority: 9, quadrant: 'Q1', source: 'Syllabus' },
  { id: 's2', name: 'Marketing Plan for Startup', category: 'Entrepreneurial', dueDate: '2026-03-01', estimatedHours: 6, description: 'Draft go-to-market strategy deck', completed: false, priority: 8, quadrant: 'Q1', source: 'Manual' },
  { id: 's3', name: 'Linear Algebra Problem Set 7', category: 'Academic', dueDate: '2026-02-25', estimatedHours: 3, description: 'Eigenvalues and eigenvectors exercises', completed: false, priority: 7, quadrant: 'Q2', source: 'Syllabus' },
  { id: 's4', name: 'Pitch Deck Revision', category: 'Entrepreneurial', dueDate: '2026-02-28', estimatedHours: 4, description: 'Revise slides for investor meeting', completed: false, priority: 8, quadrant: 'Q1', source: 'Manual' },
  { id: 's5', name: 'Econ 200 Midterm Review', category: 'Academic', dueDate: '2026-03-10', estimatedHours: 8, description: 'Review chapters 5-10 for midterm exam', completed: true, priority: 6, quadrant: 'Q2', source: 'Email' },
]

const SAMPLE_EVENTS: ScheduleEvent[] = [
  { event_title: 'CS 301 - Research Phase', date: '2026-02-24', start_time: '09:00', end_time: '11:00', category: 'Academic' },
  { event_title: 'Marketing Plan - Research', date: '2026-02-24', start_time: '14:00', end_time: '16:00', category: 'Entrepreneurial' },
  { event_title: 'Linear Algebra PS7', date: '2026-02-25', start_time: '09:00', end_time: '12:00', category: 'Academic' },
  { event_title: 'Pitch Deck Draft', date: '2026-02-25', start_time: '13:00', end_time: '15:00', category: 'Entrepreneurial' },
  { event_title: 'CS 301 - Implementation', date: '2026-02-26', start_time: '10:00', end_time: '13:00', category: 'Academic' },
  { event_title: 'Marketing Plan - Writing', date: '2026-02-26', start_time: '15:00', end_time: '17:00', category: 'Entrepreneurial' },
  { event_title: 'CS 301 - Testing', date: '2026-02-27', start_time: '09:00', end_time: '12:00', category: 'Academic' },
  { event_title: 'Pitch Deck Finalize', date: '2026-02-27', start_time: '14:00', end_time: '16:00', category: 'Entrepreneurial' },
  { event_title: 'Econ 200 Review', date: '2026-02-28', start_time: '09:00', end_time: '11:00', category: 'Academic' },
  { event_title: 'Marketing Plan - Polish', date: '2026-02-28', start_time: '13:00', end_time: '15:00', category: 'Entrepreneurial' },
]

const SAMPLE_PROGRESS: ProgressData = {
  metrics: { overall_completion_rate: 68, weekly_study_hours: 24, academic_hours: 15, entrepreneurial_hours: 9, balance_score: 72, consistency_score: 85, streak_days: 5 },
  patterns: [
    { pattern_type: 'Peak Performance', description: 'Most productive between 9am-12pm on weekdays', impact: 'Positive' },
    { pattern_type: 'Category Switching', description: 'Alternating academic and entrepreneurial tasks improves focus', impact: 'Positive' },
    { pattern_type: 'Weekend Dip', description: 'Study hours drop significantly on weekends', impact: 'Negative' },
  ],
  bottlenecks: [
    { area: 'CS 301 Project', issue: 'Implementation phase taking longer than estimated', suggested_fix: 'Break into smaller sub-tasks with 1-hour sprints' },
    { area: 'Time Balance', issue: 'Entrepreneurial tasks often delayed for academic work', suggested_fix: 'Block fixed daily time for startup tasks' },
  ],
  recommendations: [
    { title: 'Morning Academic Blocks', description: 'Schedule complex academic work in 9-12 AM slot when focus is highest', priority: 'High', expected_impact: '+15% efficiency' },
    { title: 'Pomodoro for CS 301', description: 'Use 25-min focused sprints for the distributed systems project', priority: 'High', expected_impact: 'Finish 2 days faster' },
    { title: 'Weekend Startup Sprint', description: 'Dedicate Saturday mornings to entrepreneurial tasks', priority: 'Medium', expected_impact: 'Better work-life balance' },
  ],
  summary: 'You are maintaining a solid 68% completion rate with good consistency. Your academic-entrepreneurial balance leans academic (63%/37%). Focus on the CS 301 project bottleneck and consider weekend startup sprints to improve balance.',
}

// ============================
// TYPES
// ============================

interface TaskItem {
  id: string
  name: string
  category: 'Academic' | 'Entrepreneurial'
  dueDate: string
  estimatedHours: number
  description: string
  completed: boolean
  priority: number
  quadrant: string
  source: string
}

interface ScheduleEvent {
  event_title: string
  date: string
  start_time: string
  end_time: string
  category: string
}

interface StudyPrefs {
  startTime: string
  endTime: string
  breakDuration: number
  maxDailyHours: number
  timezone: string
}

interface ProgressData {
  metrics?: { overall_completion_rate?: number; weekly_study_hours?: number; academic_hours?: number; entrepreneurial_hours?: number; balance_score?: number; consistency_score?: number; streak_days?: number }
  patterns?: Array<{ pattern_type?: string; description?: string; impact?: string }>
  bottlenecks?: Array<{ area?: string; issue?: string; suggested_fix?: string }>
  recommendations?: Array<{ title?: string; description?: string; priority?: string; expected_impact?: string }>
  summary?: string
}

// ============================
// HELPERS
// ============================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{fmtInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{fmtInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{fmtInline(line)}</p>
      })}
    </div>
  )
}

function fmtInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function parseAgentResponse(result: any) {
  try {
    let data = result?.response?.result
    if (typeof data === 'string') { try { data = JSON.parse(data) } catch { /* keep */ } }
    if (data?.response?.result) { data = data.response.result }
    return data
  } catch { return null }
}

function makeId() {
  return Math.random().toString(36).substring(2, 11) + Date.now().toString(36)
}

function getDaysUntil(dateStr: string): number {
  try { return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000) } catch { return 999 }
}

function fmtDate(d: string): string {
  try { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) } catch { return d ?? '' }
}

function fmtDay(d: string): string {
  try { return new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) } catch { return d ?? '' }
}

function quadrantColor(q: string) {
  const u = (q ?? '').toUpperCase()
  if (u.includes('Q1')) return 'bg-red-500/20 text-red-300 border-red-500/30'
  if (u.includes('Q2')) return 'bg-amber-500/20 text-amber-300 border-amber-500/30'
  if (u.includes('Q3')) return 'bg-blue-500/20 text-blue-300 border-blue-500/30'
  return 'bg-slate-500/20 text-slate-300 border-slate-500/30'
}

function catColor(c: string) {
  return (c ?? '').toLowerCase().includes('academic') ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' : 'bg-teal-500/15 text-teal-300 border-teal-500/25'
}

function isAcademic(c: string) {
  return (c ?? '').toLowerCase().includes('academic')
}

// ============================
// DONUT CHART
// ============================

function DonutChart({ value, size = 80, sw = 8, color = 'hsl(160, 70%, 40%)' }: { value: number; size?: number; sw?: number; color?: string }) {
  const r = (size - sw) / 2
  const circ = 2 * Math.PI * r
  const safe = Math.max(0, Math.min(100, value ?? 0))
  const offset = circ - (safe / 100) * circ
  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(160, 22%, 15%)" strokeWidth={sw} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={sw} strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" className="transition-all duration-700" />
    </svg>
  )
}

// ============================
// ERROR BOUNDARY
// ============================

class InlineErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: string }> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================
// MAIN PAGE
// ============================

export default function Page() {
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'schedule' | 'progress' | 'settings'>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [tasks, setTasks] = useState<TaskItem[]>([])
  const [taskFilter, setTaskFilter] = useState<'All' | 'Academic' | 'Entrepreneurial'>('All')
  const [showAddTask, setShowAddTask] = useState(false)
  const [newTask, setNewTask] = useState({ name: '', category: 'Academic' as 'Academic' | 'Entrepreneurial', dueDate: '', estimatedHours: '', description: '' })
  const [planningLoading, setPlanningLoading] = useState(false)
  const [progressLoading, setProgressLoading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [scheduleEvents, setScheduleEvents] = useState<ScheduleEvent[]>([])
  const [scheduleSummary, setScheduleSummary] = useState('')
  const [scheduleStats, setScheduleStats] = useState<{ total_events: number; total_study_hours: number; academic_hours: number; entrepreneurial_hours: number } | null>(null)
  const [progressData, setProgressData] = useState<ProgressData | null>(null)
  const [uploadLoading, setUploadLoading] = useState(false)
  const [kbDocs, setKbDocs] = useState<Array<{ fileName: string; status?: string }>>([])
  const [kbLoading, setKbLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef2 = useRef<HTMLInputElement>(null)
  const [studyPrefs, setStudyPrefs] = useState<StudyPrefs>({ startTime: '09:00', endTime: '21:00', breakDuration: 15, maxDailyHours: 8, timezone: 'America/New_York' })
  const [sampleMode, setSampleMode] = useState(false)

  // Load from localStorage
  useEffect(() => {
    try {
      const s = localStorage.getItem('studyflow_tasks')
      if (s) { const p = JSON.parse(s); if (Array.isArray(p)) setTasks(p) }
    } catch { /* */ }
    try {
      const s = localStorage.getItem('studyflow_prefs')
      if (s) { const p = JSON.parse(s); if (p && typeof p === 'object') setStudyPrefs(prev => ({ ...prev, ...p })) }
    } catch { /* */ }
  }, [])

  useEffect(() => { try { localStorage.setItem('studyflow_tasks', JSON.stringify(tasks)) } catch { /* */ } }, [tasks])
  useEffect(() => { try { localStorage.setItem('studyflow_prefs', JSON.stringify(studyPrefs)) } catch { /* */ } }, [studyPrefs])
  useEffect(() => { if (currentTab === 'settings') loadKBDocs() }, [currentTab])
  useEffect(() => { if (statusMessage) { const t = setTimeout(() => setStatusMessage(null), 6000); return () => clearTimeout(t) } }, [statusMessage])

  const activeTasks = useMemo(() => {
    const src = sampleMode ? SAMPLE_TASKS : tasks
    return taskFilter === 'All' ? src : src.filter(t => t.category === taskFilter)
  }, [tasks, taskFilter, sampleMode])

  const activeEvents = useMemo(() => sampleMode ? SAMPLE_EVENTS : scheduleEvents, [sampleMode, scheduleEvents])
  const activeProgress = useMemo(() => sampleMode ? SAMPLE_PROGRESS : progressData, [sampleMode, progressData])
  const allTasks = sampleMode ? SAMPLE_TASKS : tasks

  const stats = useMemo(() => {
    const total = allTasks.length
    const completed = allTasks.filter(t => t.completed).length
    const academic = allTasks.filter(t => t.category === 'Academic').length
    const entrepreneurial = allTasks.filter(t => t.category === 'Entrepreneurial').length
    const dueToday = allTasks.filter(t => { const d = getDaysUntil(t.dueDate); return d >= 0 && d <= 1 && !t.completed }).length
    const dueThisWeek = allTasks.filter(t => { const d = getDaysUntil(t.dueDate); return d >= 0 && d <= 7 && !t.completed }).length
    return { total, completed, academic, entrepreneurial, dueToday, dueThisWeek, completionRate: total > 0 ? Math.round((completed / total) * 100) : 0 }
  }, [allTasks])

  const eventsByDate = useMemo(() => {
    const map: Record<string, ScheduleEvent[]> = {}
    if (!Array.isArray(activeEvents)) return map
    for (const e of activeEvents) { const d = e?.date ?? 'Unknown'; if (!map[d]) map[d] = []; map[d].push(e) }
    for (const d in map) map[d].sort((a, b) => (a?.start_time ?? '').localeCompare(b?.start_time ?? ''))
    return map
  }, [activeEvents])

  const sortedDates = useMemo(() => Object.keys(eventsByDate).sort(), [eventsByDate])

  // ============================
  // HANDLERS
  // ============================

  const addTask = useCallback(() => {
    if (!newTask.name.trim() || !newTask.dueDate) { setStatusMessage({ type: 'error', text: 'Task name and due date are required.' }); return }
    const t: TaskItem = { id: makeId(), name: newTask.name.trim(), category: newTask.category, dueDate: newTask.dueDate, estimatedHours: parseFloat(newTask.estimatedHours) || 1, description: newTask.description.trim(), completed: false, priority: 5, quadrant: 'Q2', source: 'Manual' }
    setTasks(prev => [...prev, t])
    setNewTask({ name: '', category: 'Academic', dueDate: '', estimatedHours: '', description: '' })
    setShowAddTask(false)
    setStatusMessage({ type: 'success', text: `Task "${t.name}" added.` })
  }, [newTask])

  const toggleTask = useCallback((id: string) => { setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t)) }, [])
  const deleteTask = useCallback((id: string) => { setTasks(prev => prev.filter(t => t.id !== id)); setStatusMessage({ type: 'info', text: 'Task removed.' }) }, [])

  const handleGenerateSchedule = useCallback(async () => {
    const tl = sampleMode ? SAMPLE_TASKS : tasks
    if (tl.length === 0) { setStatusMessage({ type: 'error', text: 'Add tasks before generating a schedule.' }); return }
    setPlanningLoading(true)
    setActiveAgentId(AGENT_IDS.PLANNING_COORDINATOR)
    setStatusMessage({ type: 'info', text: 'Generating your smart study schedule...' })
    try {
      const msg = `Generate a smart study schedule. Here are my tasks: ${JSON.stringify(tl.filter(t => !t.completed))}. My preferences: preferred study hours ${studyPrefs.startTime}-${studyPrefs.endTime}, max daily hours: ${studyPrefs.maxDailyHours}, timezone: ${studyPrefs.timezone}, break duration: ${studyPrefs.breakDuration} minutes.`
      const result = await callAIAgent(msg, AGENT_IDS.PLANNING_COORDINATOR)
      if (result.success) {
        const data = parseAgentResponse(result)
        if (data) {
          if (Array.isArray(data?.prioritized_tasks)) {
            setTasks(prev => {
              const u = [...prev]
              for (const pt of data.prioritized_tasks) { const idx = u.findIndex(t => t.name === pt?.task_name); if (idx !== -1) { u[idx] = { ...u[idx], priority: pt?.priority_score ?? u[idx].priority, quadrant: pt?.quadrant ?? u[idx].quadrant } } }
              return u
            })
          }
          if (Array.isArray(data?.schedule_created?.events)) setScheduleEvents(data.schedule_created.events)
          setScheduleSummary(data?.overall_summary ?? '')
          if (data?.schedule_created) setScheduleStats({ total_events: data.schedule_created.total_events ?? 0, total_study_hours: data.schedule_created.total_study_hours ?? 0, academic_hours: data.schedule_created.academic_hours ?? 0, entrepreneurial_hours: data.schedule_created.entrepreneurial_hours ?? 0 })
          if (Array.isArray(data?.deadlines_found)) {
            const newTasks: TaskItem[] = []
            for (const dl of data.deadlines_found) { if (dl?.task_name && !tasks.some(t => t.name === dl.task_name)) { newTasks.push({ id: makeId(), name: dl.task_name, category: 'Academic', dueDate: dl.due_date ?? '', estimatedHours: 2, description: `${dl.assignment_type ?? ''} - ${dl.course_name ?? ''}`, completed: false, priority: 5, quadrant: 'Q2', source: dl.source ?? 'Agent' }) } }
            if (newTasks.length > 0) setTasks(prev => [...prev, ...newTasks])
          }
          setStatusMessage({ type: 'success', text: `Schedule created with ${data?.schedule_created?.total_events ?? 0} study blocks.` })
          setCurrentTab('schedule')
        } else { setStatusMessage({ type: 'error', text: 'Unexpected response format.' }) }
      } else { setStatusMessage({ type: 'error', text: result?.error ?? 'Failed to generate schedule.' }) }
    } catch { setStatusMessage({ type: 'error', text: 'Network error. Please try again.' }) }
    finally { setPlanningLoading(false); setActiveAgentId(null) }
  }, [tasks, studyPrefs, sampleMode])

  const handleAnalyzeProgress = useCallback(async () => {
    const tl = sampleMode ? SAMPLE_TASKS : tasks
    setProgressLoading(true)
    setActiveAgentId(AGENT_IDS.PROGRESS_TRACKER)
    setStatusMessage({ type: 'info', text: 'Analyzing study progress...' })
    try {
      const msg = `Analyze my study progress. Completed tasks: ${JSON.stringify(tl.filter(t => t.completed))}. Pending tasks: ${JSON.stringify(tl.filter(t => !t.completed))}. Study preferences: ${JSON.stringify(studyPrefs)}.`
      const result = await callAIAgent(msg, AGENT_IDS.PROGRESS_TRACKER)
      if (result.success) { const data = parseAgentResponse(result); if (data) { setProgressData(data); setStatusMessage({ type: 'success', text: 'Progress analysis complete.' }) } else { setStatusMessage({ type: 'error', text: 'Could not parse progress data.' }) } }
      else { setStatusMessage({ type: 'error', text: result?.error ?? 'Failed to analyze progress.' }) }
    } catch { setStatusMessage({ type: 'error', text: 'Network error.' }) }
    finally { setProgressLoading(false); setActiveAgentId(null) }
  }, [tasks, studyPrefs, sampleMode])

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadLoading(true)
    setStatusMessage({ type: 'info', text: `Uploading "${file.name}"...` })
    try {
      const result = await uploadAndTrainDocument(RAG_ID, file)
      if (result.success) { setStatusMessage({ type: 'success', text: `"${file.name}" uploaded and trained.` }); await loadKBDocs() }
      else { setStatusMessage({ type: 'error', text: result?.error ?? 'Upload failed.' }) }
    } catch { setStatusMessage({ type: 'error', text: 'Network error during upload.' }) }
    finally { setUploadLoading(false); if (fileInputRef.current) fileInputRef.current.value = ''; if (fileInputRef2.current) fileInputRef2.current.value = '' }
  }, [])

  const loadKBDocs = useCallback(async () => {
    setKbLoading(true)
    try { const r = await getDocuments(RAG_ID); if (r.success && Array.isArray(r.documents)) setKbDocs(r.documents.map(d => ({ fileName: d.fileName, status: d.status }))) } catch { /* */ }
    setKbLoading(false)
  }, [])

  const handleDeleteDoc = useCallback(async (fileName: string) => {
    try { const r = await deleteDocuments(RAG_ID, [fileName]); if (r.success) { setKbDocs(prev => prev.filter(d => d.fileName !== fileName)); setStatusMessage({ type: 'success', text: `"${fileName}" removed.` }) } else { setStatusMessage({ type: 'error', text: r?.error ?? 'Delete failed.' }) } } catch { setStatusMessage({ type: 'error', text: 'Network error.' }) }
  }, [])

  const navItems = [
    { key: 'dashboard' as const, label: 'Dashboard', icon: FiHome },
    { key: 'schedule' as const, label: 'Schedule', icon: FiCalendar },
    { key: 'progress' as const, label: 'Progress', icon: FiBarChart2 },
    { key: 'settings' as const, label: 'Settings', icon: FiSettings },
  ]

  return (
    <InlineErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* SIDEBAR */}
        <aside className={`${sidebarOpen ? 'w-60' : 'w-0 overflow-hidden'} flex-shrink-0 border-r border-border bg-card transition-all duration-300 flex flex-col`}>
          <div className="p-5 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'hsl(160, 70%, 40%)' }}>
                <FiZap className="w-4 h-4 text-white" />
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight">StudyFlow</h1>
                <p className="text-[10px] text-muted-foreground tracking-wide uppercase">AI Study Planner</p>
              </div>
            </div>
          </div>
          <nav className="flex-1 p-3 space-y-1">
            {navItems.map(item => {
              const Icon = item.icon
              const active = currentTab === item.key
              return (
                <button key={item.key} onClick={() => setCurrentTab(item.key)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${active ? '' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'}`} style={active ? { background: 'hsl(160, 70%, 40%)', color: '#fff' } : undefined}>
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              )
            })}
          </nav>
          <div className="p-3 border-t border-border">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2 px-1">AI Agents</p>
            <div className="space-y-1">
              {AGENTS_INFO.map(a => (
                <div key={a.id} className="flex items-center gap-2 px-2 py-1.5 rounded text-xs" title={a.role}>
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${activeAgentId === a.id ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
                  <span className={`truncate ${activeAgentId === a.id ? 'text-foreground' : 'text-muted-foreground'}`}>{a.name}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* MAIN */}
        <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* TOP BAR */}
          <header className="h-14 border-b border-border flex items-center justify-between px-4 flex-shrink-0 bg-card/50">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1.5 rounded-lg hover:bg-secondary transition-colors"><FiMenu className="w-4 h-4" /></button>
              <h2 className="text-sm font-semibold capitalize">{currentTab}</h2>
            </div>
            <div className="flex items-center gap-4">
              {statusMessage && (
                <div className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg max-w-md ${statusMessage.type === 'success' ? 'bg-emerald-500/15 text-emerald-400' : statusMessage.type === 'error' ? 'bg-red-500/15 text-red-400' : 'bg-blue-500/15 text-blue-400'}`}>
                  {statusMessage.type === 'success' && <FiCheckCircle className="w-3.5 h-3.5 flex-shrink-0" />}
                  {statusMessage.type === 'error' && <FiAlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />}
                  {statusMessage.type === 'info' && <FiInfo className="w-3.5 h-3.5 flex-shrink-0" />}
                  <span className="truncate">{statusMessage.text}</span>
                  <button onClick={() => setStatusMessage(null)} className="flex-shrink-0"><FiX className="w-3 h-3" /></button>
                </div>
              )}
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>Sample Data</span>
                <Switch checked={sampleMode} onCheckedChange={setSampleMode} />
              </div>
            </div>
          </header>

          {/* CONTENT */}
          <div className="flex-1 overflow-y-auto">

            {/* ========== DASHBOARD ========== */}
            {currentTab === 'dashboard' && (
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card className="bg-card border-border"><CardContent className="p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs text-muted-foreground">Due Today</span><FiAlertTriangle className="w-4 h-4 text-amber-400" /></div><p className="text-2xl font-bold">{stats.dueToday}</p><p className="text-[10px] text-muted-foreground mt-1">{stats.dueThisWeek} due this week</p></CardContent></Card>
                  <Card className="bg-card border-border"><CardContent className="p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs text-muted-foreground">Completion</span><FiCheckCircle className="w-4 h-4" style={{ color: 'hsl(160, 70%, 40%)' }} /></div><p className="text-2xl font-bold">{stats.completionRate}%</p><p className="text-[10px] text-muted-foreground mt-1">{stats.completed}/{stats.total} tasks done</p></CardContent></Card>
                  <Card className="bg-card border-border"><CardContent className="p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs text-muted-foreground">Academic</span><FiBookOpen className="w-4 h-4 text-emerald-400" /></div><p className="text-2xl font-bold">{stats.academic}</p><p className="text-[10px] text-muted-foreground mt-1">tasks</p></CardContent></Card>
                  <Card className="bg-card border-border"><CardContent className="p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs text-muted-foreground">Entrepreneurial</span><FiBriefcase className="w-4 h-4 text-teal-400" /></div><p className="text-2xl font-bold">{stats.entrepreneurial}</p><p className="text-[10px] text-muted-foreground mt-1">tasks</p></CardContent></Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                  {/* LEFT: Tasks */}
                  <div className="lg:col-span-3 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold">Priority Tasks</h3>
                        <div className="flex bg-secondary rounded-lg p-0.5">
                          {(['All', 'Academic', 'Entrepreneurial'] as const).map(f => (
                            <button key={f} onClick={() => setTaskFilter(f)} className={`px-3 py-1 text-xs rounded-md transition-all ${taskFilter === f ? 'text-white' : 'text-muted-foreground hover:text-foreground'}`} style={taskFilter === f ? { background: 'hsl(160, 70%, 40%)' } : undefined}>{f}</button>
                          ))}
                        </div>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => setShowAddTask(!showAddTask)} className="text-xs gap-1.5 border-border hover:bg-secondary">
                        {showAddTask ? <FiX className="w-3.5 h-3.5" /> : <FiPlus className="w-3.5 h-3.5" />}
                        {showAddTask ? 'Cancel' : 'Add Task'}
                      </Button>
                    </div>

                    {showAddTask && (
                      <Card className="bg-card border-border">
                        <CardContent className="p-4 space-y-3">
                          <div className="grid grid-cols-2 gap-3">
                            <div><Label className="text-xs text-muted-foreground">Task Name *</Label><Input placeholder="e.g. CS 301 Homework" className="mt-1 bg-secondary border-border text-sm" value={newTask.name} onChange={e => setNewTask(prev => ({ ...prev, name: e.target.value }))} /></div>
                            <div><Label className="text-xs text-muted-foreground">Category *</Label><Select value={newTask.category} onValueChange={v => setNewTask(prev => ({ ...prev, category: v as 'Academic' | 'Entrepreneurial' }))}><SelectTrigger className="mt-1 bg-secondary border-border text-sm"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Academic">Academic</SelectItem><SelectItem value="Entrepreneurial">Entrepreneurial</SelectItem></SelectContent></Select></div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div><Label className="text-xs text-muted-foreground">Due Date *</Label><Input type="date" className="mt-1 bg-secondary border-border text-sm" value={newTask.dueDate} onChange={e => setNewTask(prev => ({ ...prev, dueDate: e.target.value }))} /></div>
                            <div><Label className="text-xs text-muted-foreground">Estimated Hours</Label><Input type="number" min="0.5" step="0.5" placeholder="2" className="mt-1 bg-secondary border-border text-sm" value={newTask.estimatedHours} onChange={e => setNewTask(prev => ({ ...prev, estimatedHours: e.target.value }))} /></div>
                          </div>
                          <div><Label className="text-xs text-muted-foreground">Description</Label><Textarea placeholder="Optional notes..." className="mt-1 bg-secondary border-border text-sm resize-none" rows={2} value={newTask.description} onChange={e => setNewTask(prev => ({ ...prev, description: e.target.value }))} /></div>
                          <Button onClick={addTask} className="w-full text-sm font-medium" style={{ background: 'hsl(160, 70%, 40%)', color: '#fff' }}><FiPlus className="w-4 h-4 mr-2" /> Add Task</Button>
                        </CardContent>
                      </Card>
                    )}

                    <ScrollArea className="h-[420px]">
                      <div className="space-y-2 pr-2">
                        {activeTasks.length === 0 && (
                          <Card className="bg-card border-border border-dashed"><CardContent className="p-8 text-center"><FiTarget className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" /><p className="text-sm font-medium text-muted-foreground">No tasks yet</p><p className="text-xs text-muted-foreground/60 mt-1">Upload a syllabus or add a task to get started</p></CardContent></Card>
                        )}
                        {activeTasks.map(task => {
                          const days = getDaysUntil(task.dueDate)
                          const overdue = days < 0 && !task.completed
                          const urgent = days >= 0 && days <= 2 && !task.completed
                          return (
                            <Card key={task.id} className={`bg-card border-border transition-all duration-200 hover:border-border/80 ${task.completed ? 'opacity-60' : ''}`}>
                              <CardContent className="p-3">
                                <div className="flex items-start gap-3">
                                  <button onClick={() => !sampleMode && toggleTask(task.id)} className={`mt-0.5 w-5 h-5 rounded-md border flex-shrink-0 flex items-center justify-center transition-all ${task.completed ? 'border-emerald-500 bg-emerald-500/20' : 'border-muted-foreground/30 hover:border-muted-foreground/60'}`}>{task.completed && <FiCheck className="w-3 h-3 text-emerald-400" />}</button>
                                  <div className="flex-1 min-w-0">
                                    <p className={`text-sm font-medium ${task.completed ? 'line-through text-muted-foreground' : ''}`}>{task.name}</p>
                                    {task.description && <p className="text-xs text-muted-foreground truncate mb-1.5">{task.description}</p>}
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${catColor(task.category)}`}>{isAcademic(task.category) ? <FiBookOpen className="w-2.5 h-2.5 mr-1" /> : <FiBriefcase className="w-2.5 h-2.5 mr-1" />}{task.category}</Badge>
                                      {task.quadrant && <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${quadrantColor(task.quadrant)}`}>{task.quadrant}</Badge>}
                                      <span className="text-[10px] text-muted-foreground flex items-center gap-1"><FiClock className="w-3 h-3" />{task.estimatedHours}h</span>
                                      <span className={`text-[10px] flex items-center gap-1 ${overdue ? 'text-red-400' : urgent ? 'text-amber-400' : 'text-muted-foreground'}`}><FiCalendar className="w-3 h-3" />{fmtDate(task.dueDate)}{overdue && ' (overdue)'}{urgent && !overdue && ` (${days}d)`}</span>
                                      {task.source && <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-border text-muted-foreground">{task.source}</Badge>}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-mono text-muted-foreground">{task.priority}</span>
                                    <FiStar className={`w-3 h-3 ${task.priority >= 8 ? 'text-amber-400' : 'text-muted-foreground/30'}`} />
                                    {!sampleMode && <button onClick={() => deleteTask(task.id)} className="p-1 rounded hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors"><FiTrash2 className="w-3.5 h-3.5" /></button>}
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          )
                        })}
                      </div>
                    </ScrollArea>
                  </div>

                  {/* RIGHT */}
                  <div className="lg:col-span-2 space-y-4">
                    <button onClick={handleGenerateSchedule} disabled={planningLoading} className="w-full p-4 rounded-xl text-left transition-all duration-300 hover:shadow-lg hover:shadow-emerald-500/10 disabled:opacity-70 border border-emerald-500/20" style={{ background: 'linear-gradient(135deg, hsl(160, 70%, 40%) 0%, hsl(180, 55%, 35%) 100%)' }}>
                      <div className="flex items-center gap-3">
                        {planningLoading ? <FiLoader className="w-5 h-5 text-white animate-spin" /> : <FiZap className="w-5 h-5 text-white" />}
                        <div><p className="text-sm font-semibold text-white">{planningLoading ? 'Generating Schedule...' : 'Generate Smart Schedule'}</p><p className="text-[10px] text-white/70 mt-0.5">AI analyzes priorities and creates optimal study blocks</p></div>
                        <FiArrowRight className="w-4 h-4 text-white/80 ml-auto" />
                      </div>
                    </button>

                    {(scheduleSummary || sampleMode) && (
                      <Card className="bg-card border-border">
                        <CardHeader className="py-3 px-4"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1.5"><FiInfo className="w-3.5 h-3.5" /> Plan Summary</CardTitle></CardHeader>
                        <CardContent className="px-4 pb-4"><div className="text-xs text-foreground/80 leading-relaxed">{renderMarkdown(sampleMode ? 'Your schedule balances 5 tasks across the week. Academic work is front-loaded in mornings, with entrepreneurial blocks in the afternoon. You have **15 academic hours** and **9 entrepreneurial hours** planned.' : scheduleSummary)}</div></CardContent>
                      </Card>
                    )}

                    <Card className="bg-card border-border">
                      <CardHeader className="py-3 px-4"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1.5"><FiUpload className="w-3.5 h-3.5" /> Upload Syllabus</CardTitle></CardHeader>
                      <CardContent className="px-4 pb-4">
                        <div className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-muted-foreground/40 transition-colors cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                          <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleFileUpload} />
                          {uploadLoading ? (
                            <div className="flex items-center justify-center gap-2"><FiLoader className="w-5 h-5 animate-spin" style={{ color: 'hsl(160, 70%, 40%)' }} /><span className="text-xs text-muted-foreground">Processing...</span></div>
                          ) : (
                            <><FiFile className="w-6 h-6 mx-auto mb-2 text-muted-foreground/40" /><p className="text-xs text-muted-foreground">Drop or click to upload PDF, DOCX, or TXT</p><p className="text-[10px] text-muted-foreground/60 mt-1">AI will extract deadlines automatically</p></>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-card border-border">
                      <CardHeader className="py-3 px-4"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1.5"><FiCalendar className="w-3.5 h-3.5" /> Upcoming</CardTitle></CardHeader>
                      <CardContent className="px-4 pb-4">
                        {activeEvents.length === 0 && !sampleMode ? (
                          <p className="text-xs text-muted-foreground/60 text-center py-4">Generate a schedule to see upcoming events</p>
                        ) : (
                          <div className="space-y-2">
                            {activeEvents.slice(0, 4).map((evt, i) => (
                              <div key={i} className="flex items-center gap-2 text-xs">
                                <div className={`w-1 h-8 rounded-full ${isAcademic(evt?.category ?? '') ? 'bg-emerald-500' : 'bg-teal-400'}`} />
                                <div className="flex-1 min-w-0"><p className="font-medium truncate">{evt?.event_title ?? ''}</p><p className="text-muted-foreground">{fmtDate(evt?.date ?? '')} {evt?.start_time ?? ''}-{evt?.end_time ?? ''}</p></div>
                              </div>
                            ))}
                            {activeEvents.length > 4 && <button onClick={() => setCurrentTab('schedule')} className="text-[10px] flex items-center gap-1 hover:underline" style={{ color: 'hsl(160, 70%, 40%)' }}>View all {activeEvents.length} events <FiArrowRight className="w-3 h-3" /></button>}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            )}

            {/* ========== SCHEDULE ========== */}
            {currentTab === 'schedule' && (
              <div className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold tracking-tight">Weekly Schedule</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{(scheduleStats || sampleMode) ? `${sampleMode ? 10 : scheduleStats?.total_events ?? 0} study blocks - ${sampleMode ? 24 : scheduleStats?.total_study_hours ?? 0} hours total` : 'Generate a schedule from the dashboard to populate this view'}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={handleGenerateSchedule} disabled={planningLoading} className="text-xs gap-1.5 border-border">{planningLoading ? <FiLoader className="w-3.5 h-3.5 animate-spin" /> : <FiRefreshCw className="w-3.5 h-3.5" />}Re-optimize</Button>
                </div>

                {(scheduleStats || sampleMode) && (
                  <div className="grid grid-cols-4 gap-3">
                    <div className="bg-card border border-border rounded-lg p-3"><p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total Events</p><p className="text-xl font-bold mt-1">{sampleMode ? 10 : scheduleStats?.total_events ?? 0}</p></div>
                    <div className="bg-card border border-border rounded-lg p-3"><p className="text-[10px] text-muted-foreground uppercase tracking-wider">Study Hours</p><p className="text-xl font-bold mt-1">{sampleMode ? 24 : scheduleStats?.total_study_hours ?? 0}h</p></div>
                    <div className="bg-card border border-border rounded-lg p-3"><p className="text-[10px] text-muted-foreground uppercase tracking-wider">Academic</p><p className="text-xl font-bold mt-1 text-emerald-400">{sampleMode ? 15 : scheduleStats?.academic_hours ?? 0}h</p></div>
                    <div className="bg-card border border-border rounded-lg p-3"><p className="text-[10px] text-muted-foreground uppercase tracking-wider">Entrepreneurial</p><p className="text-xl font-bold mt-1 text-teal-400">{sampleMode ? 9 : scheduleStats?.entrepreneurial_hours ?? 0}h</p></div>
                  </div>
                )}

                {sortedDates.length === 0 && !sampleMode ? (
                  <Card className="bg-card border-border border-dashed"><CardContent className="p-12 text-center"><FiCalendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" /><h4 className="text-sm font-medium text-muted-foreground">No schedule yet</h4><p className="text-xs text-muted-foreground/60 mt-1 max-w-sm mx-auto">Go to Dashboard, add tasks, and click Generate Smart Schedule.</p><Button size="sm" className="mt-4 text-xs" onClick={() => setCurrentTab('dashboard')} style={{ background: 'hsl(160, 70%, 40%)', color: '#fff' }}>Go to Dashboard <FiArrowRight className="w-3 h-3 ml-1.5" /></Button></CardContent></Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                    {sortedDates.map(date => (
                      <Card key={date} className="bg-card border-border">
                        <CardHeader className="py-3 px-4 border-b border-border"><CardTitle className="text-xs font-semibold">{fmtDay(date)}</CardTitle></CardHeader>
                        <CardContent className="p-2 space-y-1.5">
                          {(eventsByDate[date] ?? []).map((evt, i) => {
                            const acad = isAcademic(evt?.category ?? '')
                            return (
                              <div key={i} className={`rounded-lg p-2.5 border ${acad ? 'bg-emerald-500/10 border-emerald-500/15' : 'bg-teal-500/10 border-teal-500/15'}`}>
                                <p className="text-xs font-medium mb-1 leading-tight">{evt?.event_title ?? ''}</p>
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] text-muted-foreground flex items-center gap-1"><FiClock className="w-3 h-3" />{evt?.start_time ?? ''} - {evt?.end_time ?? ''}</span>
                                  <Badge variant="outline" className={`text-[10px] px-1 py-0 ${acad ? 'border-emerald-500/30 text-emerald-400' : 'border-teal-500/30 text-teal-400'}`}>{acad ? <FiBookOpen className="w-2.5 h-2.5" /> : <FiBriefcase className="w-2.5 h-2.5" />}</Badge>
                                </div>
                              </div>
                            )
                          })}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {(scheduleSummary || sampleMode) && (
                  <Card className="bg-card border-border">
                    <CardHeader className="py-3 px-4"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1.5"><FiInfo className="w-3.5 h-3.5" /> Schedule Summary</CardTitle></CardHeader>
                    <CardContent className="px-4 pb-4"><div className="text-sm text-foreground/80 leading-relaxed">{renderMarkdown(sampleMode ? 'Your weekly schedule has been optimized for maximum productivity. **Morning blocks** (9-12 PM) are reserved for deep academic work. **Afternoon blocks** (1-5 PM) alternate between academic and entrepreneurial tasks. The CS 301 project has been spread across 3 sessions for sustained progress.' : scheduleSummary)}</div></CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* ========== PROGRESS ========== */}
            {currentTab === 'progress' && (
              <div className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div><h3 className="text-lg font-bold tracking-tight">Progress Analytics</h3><p className="text-xs text-muted-foreground mt-0.5">Track your study patterns and get AI recommendations</p></div>
                  <Button onClick={handleAnalyzeProgress} disabled={progressLoading} className="text-xs gap-1.5" style={{ background: 'hsl(160, 70%, 40%)', color: '#fff' }}>{progressLoading ? <FiLoader className="w-3.5 h-3.5 animate-spin" /> : <FiTrendingUp className="w-3.5 h-3.5" />}{progressLoading ? 'Analyzing...' : 'Analyze Progress'}</Button>
                </div>

                {!activeProgress && !sampleMode ? (
                  <Card className="bg-card border-border border-dashed"><CardContent className="p-12 text-center"><FiBarChart2 className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" /><h4 className="text-sm font-medium text-muted-foreground">No progress data yet</h4><p className="text-xs text-muted-foreground/60 mt-1 max-w-sm mx-auto">Complete some tasks and click Analyze Progress to see your study patterns.</p></CardContent></Card>
                ) : (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <Card className="bg-card border-border"><CardContent className="p-4 flex items-center gap-4"><div className="relative"><DonutChart value={activeProgress?.metrics?.overall_completion_rate ?? 0} size={64} sw={6} /><span className="absolute inset-0 flex items-center justify-center text-xs font-bold">{activeProgress?.metrics?.overall_completion_rate ?? 0}%</span></div><div><p className="text-[10px] text-muted-foreground uppercase tracking-wider">Completion</p><p className="text-sm font-semibold mt-0.5">Rate</p></div></CardContent></Card>
                      <Card className="bg-card border-border"><CardContent className="p-4"><p className="text-[10px] text-muted-foreground uppercase tracking-wider">Weekly Hours</p><p className="text-2xl font-bold mt-1">{activeProgress?.metrics?.weekly_study_hours ?? 0}h</p><div className="flex items-center gap-2 mt-2"><div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(activeProgress?.metrics?.weekly_study_hours ?? 0) > 0 ? (((activeProgress?.metrics?.academic_hours ?? 0) / (activeProgress?.metrics?.weekly_study_hours ?? 1)) * 100) : 50}%` }} /></div><span className="text-[10px] text-muted-foreground">{activeProgress?.metrics?.academic_hours ?? 0}a / {activeProgress?.metrics?.entrepreneurial_hours ?? 0}e</span></div></CardContent></Card>
                      <Card className="bg-card border-border"><CardContent className="p-4"><div className="flex items-center justify-between mb-1"><p className="text-[10px] text-muted-foreground uppercase tracking-wider">Balance</p><FiTarget className="w-3.5 h-3.5 text-muted-foreground" /></div><p className="text-2xl font-bold">{activeProgress?.metrics?.balance_score ?? 0}</p><Progress value={activeProgress?.metrics?.balance_score ?? 0} className="mt-2 h-1.5" /></CardContent></Card>
                      <Card className="bg-card border-border"><CardContent className="p-4"><div className="flex items-center justify-between mb-1"><p className="text-[10px] text-muted-foreground uppercase tracking-wider">Streak</p><FiZap className="w-3.5 h-3.5" style={{ color: 'hsl(160, 70%, 40%)' }} /></div><p className="text-2xl font-bold">{activeProgress?.metrics?.streak_days ?? 0} <span className="text-sm font-normal text-muted-foreground">days</span></p><p className="text-[10px] text-muted-foreground mt-1">Consistency: {activeProgress?.metrics?.consistency_score ?? 0}%</p></CardContent></Card>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        {/* Patterns */}
                        <Card className="bg-card border-border">
                          <CardHeader className="py-3 px-4"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1.5"><FiTrendingUp className="w-3.5 h-3.5" /> Study Patterns</CardTitle></CardHeader>
                          <CardContent className="px-4 pb-4 space-y-2">
                            {Array.isArray(activeProgress?.patterns) && activeProgress.patterns.length > 0 ? activeProgress.patterns.map((p, i) => (
                              <div key={i} className="flex items-start gap-3 p-2.5 rounded-lg bg-secondary/50">
                                <div className={`w-1.5 h-1.5 rounded-full mt-1.5 ${(p?.impact ?? '').toLowerCase() === 'positive' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                                <div><p className="text-xs font-medium">{p?.pattern_type ?? ''}</p><p className="text-xs text-muted-foreground mt-0.5">{p?.description ?? ''}</p><Badge variant="outline" className={`text-[10px] px-1.5 py-0 mt-1 ${(p?.impact ?? '').toLowerCase() === 'positive' ? 'border-emerald-500/30 text-emerald-400' : 'border-amber-500/30 text-amber-400'}`}>{p?.impact ?? ''}</Badge></div>
                              </div>
                            )) : <p className="text-xs text-muted-foreground text-center py-3">No patterns detected yet</p>}
                          </CardContent>
                        </Card>
                        {/* Bottlenecks */}
                        <Card className="bg-card border-border">
                          <CardHeader className="py-3 px-4"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1.5"><FiAlertTriangle className="w-3.5 h-3.5" /> Bottlenecks</CardTitle></CardHeader>
                          <CardContent className="px-4 pb-4 space-y-2">
                            {Array.isArray(activeProgress?.bottlenecks) && activeProgress.bottlenecks.length > 0 ? activeProgress.bottlenecks.map((b, i) => (
                              <div key={i} className="p-3 rounded-lg bg-red-500/5 border border-red-500/10">
                                <p className="text-xs font-medium text-red-300">{b?.area ?? ''}</p>
                                <p className="text-xs text-muted-foreground mt-1">{b?.issue ?? ''}</p>
                                <div className="flex items-start gap-1.5 mt-2 text-xs" style={{ color: 'hsl(160, 70%, 40%)' }}><FiCheckCircle className="w-3 h-3 mt-0.5 flex-shrink-0" /><span>{b?.suggested_fix ?? ''}</span></div>
                              </div>
                            )) : <p className="text-xs text-muted-foreground text-center py-3">No bottlenecks detected</p>}
                          </CardContent>
                        </Card>
                      </div>

                      <div className="space-y-4">
                        {/* Recommendations */}
                        <Card className="bg-card border-border">
                          <CardHeader className="py-3 px-4"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1.5"><FiStar className="w-3.5 h-3.5" /> AI Recommendations</CardTitle></CardHeader>
                          <CardContent className="px-4 pb-4 space-y-2">
                            {Array.isArray(activeProgress?.recommendations) && activeProgress.recommendations.length > 0 ? activeProgress.recommendations.map((r, i) => (
                              <div key={i} className="p-3 rounded-lg bg-secondary/50 border border-border">
                                <div className="flex items-center justify-between mb-1"><p className="text-xs font-semibold">{r?.title ?? ''}</p><Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${(r?.priority ?? '').toLowerCase() === 'high' ? 'border-red-500/30 text-red-300' : (r?.priority ?? '').toLowerCase() === 'medium' ? 'border-amber-500/30 text-amber-300' : 'border-blue-500/30 text-blue-300'}`}>{r?.priority ?? ''}</Badge></div>
                                <p className="text-xs text-muted-foreground">{r?.description ?? ''}</p>
                                {r?.expected_impact && <div className="flex items-center gap-1.5 mt-2"><FiTrendingUp className="w-3 h-3" style={{ color: 'hsl(160, 70%, 40%)' }} /><span className="text-[10px] font-medium" style={{ color: 'hsl(160, 70%, 40%)' }}>{r.expected_impact}</span></div>}
                              </div>
                            )) : <p className="text-xs text-muted-foreground text-center py-3">No recommendations yet</p>}
                          </CardContent>
                        </Card>
                        {/* Summary */}
                        {activeProgress?.summary && (
                          <Card className="bg-card border-border">
                            <CardHeader className="py-3 px-4"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1.5"><FiInfo className="w-3.5 h-3.5" /> Summary</CardTitle></CardHeader>
                            <CardContent className="px-4 pb-4"><div className="text-sm text-foreground/80 leading-relaxed">{renderMarkdown(activeProgress.summary)}</div></CardContent>
                          </Card>
                        )}
                        {/* Completed Tasks */}
                        <Card className="bg-card border-border">
                          <CardHeader className="py-3 px-4"><CardTitle className="text-xs text-muted-foreground flex items-center gap-1.5"><FiCheckCircle className="w-3.5 h-3.5" /> Completed Tasks</CardTitle></CardHeader>
                          <CardContent className="px-4 pb-4">
                            {allTasks.filter(t => t.completed).length === 0 ? <p className="text-xs text-muted-foreground text-center py-3">No tasks completed yet</p> : (
                              <div className="space-y-1.5">
                                {allTasks.filter(t => t.completed).map(t => (
                                  <div key={t.id} className="flex items-center gap-2 text-xs p-2 rounded-lg bg-emerald-500/5">
                                    <FiCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                                    <span className="flex-1 truncate">{t.name}</span>
                                    <Badge variant="outline" className={`text-[10px] px-1 py-0 ${catColor(t.category)}`}>{t.category === 'Academic' ? 'A' : 'E'}</Badge>
                                  </div>
                                ))}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ========== SETTINGS ========== */}
            {currentTab === 'settings' && (
              <div className="p-6 space-y-6 max-w-3xl">
                <div><h3 className="text-lg font-bold tracking-tight">Settings</h3><p className="text-xs text-muted-foreground mt-0.5">Configure your study preferences and integrations</p></div>

                <Card className="bg-card border-border">
                  <CardHeader className="py-3 px-4"><CardTitle className="text-sm">Connected Accounts</CardTitle></CardHeader>
                  <CardContent className="px-4 pb-4 space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                      <div className="flex items-center gap-3"><div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center"><span className="text-xs font-bold text-red-400">G</span></div><div><p className="text-sm font-medium">Gmail</p><p className="text-[10px] text-muted-foreground">Scans emails for deadlines</p></div></div>
                      <Badge className="text-[10px] bg-emerald-500/15 text-emerald-400 border-emerald-500/25">Connected</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                      <div className="flex items-center gap-3"><div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center"><FiCalendar className="w-4 h-4 text-blue-400" /></div><div><p className="text-sm font-medium">Google Calendar</p><p className="text-[10px] text-muted-foreground">Syncs study blocks automatically</p></div></div>
                      <Badge className="text-[10px] bg-emerald-500/15 text-emerald-400 border-emerald-500/25">Connected</Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader className="py-3 px-4"><CardTitle className="text-sm">Study Preferences</CardTitle></CardHeader>
                  <CardContent className="px-4 pb-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div><Label className="text-xs text-muted-foreground">Study Start Time</Label><Input type="time" className="mt-1 bg-secondary border-border text-sm" value={studyPrefs.startTime} onChange={e => setStudyPrefs(prev => ({ ...prev, startTime: e.target.value }))} /></div>
                      <div><Label className="text-xs text-muted-foreground">Study End Time</Label><Input type="time" className="mt-1 bg-secondary border-border text-sm" value={studyPrefs.endTime} onChange={e => setStudyPrefs(prev => ({ ...prev, endTime: e.target.value }))} /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div><Label className="text-xs text-muted-foreground">Break Duration (min)</Label><Input type="number" min="5" max="60" step="5" className="mt-1 bg-secondary border-border text-sm" value={studyPrefs.breakDuration} onChange={e => setStudyPrefs(prev => ({ ...prev, breakDuration: parseInt(e.target.value) || 15 }))} /></div>
                      <div><Label className="text-xs text-muted-foreground">Max Daily Hours</Label><Input type="number" min="1" max="16" step="0.5" className="mt-1 bg-secondary border-border text-sm" value={studyPrefs.maxDailyHours} onChange={e => setStudyPrefs(prev => ({ ...prev, maxDailyHours: parseFloat(e.target.value) || 8 }))} /></div>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Timezone</Label>
                      <Select value={studyPrefs.timezone} onValueChange={v => setStudyPrefs(prev => ({ ...prev, timezone: v }))}>
                        <SelectTrigger className="mt-1 bg-secondary border-border text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="America/New_York">Eastern (ET)</SelectItem>
                          <SelectItem value="America/Chicago">Central (CT)</SelectItem>
                          <SelectItem value="America/Denver">Mountain (MT)</SelectItem>
                          <SelectItem value="America/Los_Angeles">Pacific (PT)</SelectItem>
                          <SelectItem value="UTC">UTC</SelectItem>
                          <SelectItem value="Europe/London">London (GMT)</SelectItem>
                          <SelectItem value="Europe/Berlin">Berlin (CET)</SelectItem>
                          <SelectItem value="Asia/Tokyo">Tokyo (JST)</SelectItem>
                          <SelectItem value="Asia/Kolkata">India (IST)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader className="py-3 px-4 flex flex-row items-center justify-between">
                    <CardTitle className="text-sm">Knowledge Base</CardTitle>
                    <Button size="sm" variant="outline" onClick={loadKBDocs} disabled={kbLoading} className="text-xs gap-1.5 border-border">{kbLoading ? <FiLoader className="w-3.5 h-3.5 animate-spin" /> : <FiRefreshCw className="w-3.5 h-3.5" />}Refresh</Button>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-3">
                    <div className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-muted-foreground/40 transition-colors cursor-pointer" onClick={() => fileInputRef2.current?.click()}>
                      <input ref={fileInputRef2} type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleFileUpload} />
                      {uploadLoading ? (
                        <div className="flex items-center justify-center gap-2"><FiLoader className="w-5 h-5 animate-spin" style={{ color: 'hsl(160, 70%, 40%)' }} /><span className="text-xs text-muted-foreground">Processing document...</span></div>
                      ) : (
                        <><FiUpload className="w-5 h-5 mx-auto mb-2 text-muted-foreground/40" /><p className="text-xs text-muted-foreground">Upload syllabus (PDF, DOCX, TXT)</p></>
                      )}
                    </div>
                    {kbDocs.length > 0 && (
                      <div className="space-y-1.5">
                        {kbDocs.map((doc, i) => (
                          <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-secondary/50">
                            <div className="flex items-center gap-2"><FiFile className="w-4 h-4 text-muted-foreground" /><span className="text-xs font-medium truncate max-w-[200px]">{doc.fileName}</span><Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-500/30 text-emerald-400">{doc.status ?? 'active'}</Badge></div>
                            <button onClick={() => handleDeleteDoc(doc.fileName)} className="p-1 rounded hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors"><FiTrash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        ))}
                      </div>
                    )}
                    {kbDocs.length === 0 && !kbLoading && <p className="text-xs text-muted-foreground/60 text-center py-2">No documents uploaded yet</p>}
                  </CardContent>
                </Card>
              </div>
            )}

          </div>
        </main>
      </div>
    </InlineErrorBoundary>
  )
}

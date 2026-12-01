import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'

const TEMPLATES = {
  dog_morning: { title: 'Spacer z psem (rano)', weight: 2, startHour: 7 },
  dog_afternoon: { title: 'Spacer z psem (popołudnie)', weight: 2, startHour: 14 },
  dog_evening: { title: 'Spacer z psem (wieczór)', weight: 2, startHour: 20 },
  dog_teeth: { title: 'Mycie zębów psa', weight: 1, startHour: 20 },
  dishwasher: { title: 'Opróżnianie zmywarki', weight: 1, startHour: 10 },
  room: { title: 'Sprzątanie pokoju', weight: 3, startHour: 10 },
  garbage: { title: 'Wyniesienie śmieci', weight: 1, startHour: 7 },
  custom: { title: 'Własne zadanie', weight: 1 }
}

const WEEKDAYS_SHORT = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd']
const MONTH_NAMES = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień']

const urlB64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - base64String.length % 4) % 4)
  const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

const CustomSelect = ({ value, onChange, options, size = 'normal' }) => {
  const [isOpen, setIsOpen] = useState(false)
  const selectedOption = options.find(opt => String(opt.value) === String(value))
  
  const paddingClass = size === 'small' ? 'p-2.5 text-xs' : 'p-3 text-sm'
  const itemPaddingClass = size === 'small' ? 'px-3 py-2 text-xs' : 'px-3 py-2.5 text-sm'

  return (
    <div className="relative w-full">
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full bg-white/[0.04] border border-white/[0.08] text-[#F7F4EB] rounded-xl flex justify-between items-center cursor-pointer transition-colors hover:bg-white/[0.06] ${paddingClass}`}
      >
        <span className="truncate pr-2">{selectedOption ? selectedOption.label : 'Wybierz...'}</span>
        <svg className={`w-3.5 h-3.5 text-[#F7F4EB]/50 transition-transform duration-200 flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
      </div>
      
      {isOpen && (
        <>
          <div className="fixed inset-0 z-[100]" onClick={() => setIsOpen(false)}></div>
          <div className="absolute z-[101] w-full mt-1.5 bg-[#120816]/90 backdrop-blur-[20px] border border-white/[0.12] rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.6)] max-h-56 overflow-y-auto custom-scrollbar">
            <div className="p-1.5 flex flex-col gap-0.5">
              {options.map((opt) => (
                <div 
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value)
                    setIsOpen(false)
                  }}
                  className={`${itemPaddingClass} rounded-lg cursor-pointer transition-all ${String(value) === String(opt.value) ? 'bg-white/[0.12] text-[#F7F4EB] font-bold' : 'text-[#F7F4EB]/70 hover:bg-white/[0.04] hover:text-[#F7F4EB]'}`}
                >
                  {opt.label}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default function App() {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()

  const [pin, setPin] = useState('')
  const [user, setUser] = useState(null)
  const [isSessionLoading, setIsSessionLoading] = useState(true)
  const [error, setError] = useState('')
  const [allTasks, setAllTasks] = useState([])
  const [teens, setTeens] = useState([])
  
  const [budgets, setBudgets] = useState({})

  const [pushSupported, setPushSupported] = useState(false)
  const [isPushEnabled, setIsPushEnabled] = useState(false)

  const [isPlannerOpen, setIsPlannerOpen] = useState(false)
  const [plannerMonthOffset, setPlannerMonthOffset] = useState(0) 
  const [taskMode, setTaskMode] = useState('base')
  const [taskTemplate, setTaskTemplate] = useState('dog_morning')
  const [assigneeId, setAssigneeId] = useState('all') 
  const [selectedDays, setSelectedDays] = useState([]) 
  const [customTitle, setCustomTitle] = useState('')
  const [customWeight, setCustomWeight] = useState(1)
  const [bountyReward, setBountyReward] = useState(10)
  const [startDate, setStartDate] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [editingTaskId, setEditingTaskId] = useState(null)

  const [templateStart, setTemplateStart] = useState('07:00')
  const [templateDue, setTemplateDue] = useState('23:59')
  const [templateWeight, setTemplateWeight] = useState(1)

  const [filterTeen, setFilterTeen] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterType, setFilterType] = useState('all') 
  const [calendarFilterDay, setCalendarFilterDay] = useState(null)
  
  const [dashboardMonth, setDashboardMonth] = useState(currentMonth)
  const [dashboardYear, setDashboardYear] = useState(currentYear)
  
  const [overviewMonth, setOverviewMonth] = useState(currentMonth)
  const [overviewYear, setOverviewYear] = useState(currentYear)

  const [teenFilterStatus, setTeenFilterStatus] = useState('today') 
  const [parentTab, setParentTab] = useState('dashboard') 
  const [teenTab, setTeenTab] = useState('active') 
  const [expandedTeenId, setExpandedTeenId] = useState(null)
  const [expandedDetailsTeenId, setExpandedDetailsTeenId] = useState(null) 
  const [expandedMonth, setExpandedMonth] = useState(null) 

  const [toastMessage, setToastMessage] = useState('')

  const yearsOptions = []
  for (let y = 2026; y <= currentYear + 1; y++) {
    yearsOptions.push({ value: y, label: y.toString() })
  }

  const currentMonthName = now.toLocaleString('pl-PL', { month: 'long', year: 'numeric' }).toUpperCase()
  const currentMonthNameOnly = now.toLocaleString('pl-PL', { month: 'long' }).toUpperCase()
  
  const nextMonthDate = new Date(currentYear, currentMonth + 1, 1)
  const nextMonthNameOnly = nextMonthDate.toLocaleString('pl-PL', { month: 'long' }).toUpperCase()

  const startOfThisMonth = new Date(currentYear, currentMonth, 1).toISOString()

  // Kalendarz dla Przeglądu Zadań
  const overviewDaysInMonth = new Date(overviewYear, overviewMonth + 1, 0).getDate()
  const overviewDaysArray = Array.from({ length: overviewDaysInMonth }, (_, i) => i + 1)
  const overviewFirstDayOffset = (new Date(overviewYear, overviewMonth, 1).getDay() + 6) % 7
  const isOverviewWeekendDay = (day) => {
    const dayOfWeek = (new Date(overviewYear, overviewMonth, day).getDay() + 6) % 7
    return dayOfWeek >= 5
  }

  // Kalendarz dla Kreatora
  const plannerDate = new Date(currentYear, currentMonth + plannerMonthOffset, 1)
  const plannerYear = plannerDate.getFullYear()
  const plannerMonth = plannerDate.getMonth()
  const plannerDaysInMonth = new Date(plannerYear, plannerMonth + 1, 0).getDate()
  const plannerDaysArray = Array.from({ length: plannerDaysInMonth }, (_, i) => i + 1)
  const plannerFirstDayOffset = (new Date(plannerYear, plannerMonth, 1).getDay() + 6) % 7

  const isPlannerWeekendDay = (day) => {
    const dayOfWeek = (new Date(plannerYear, plannerMonth, day).getDay() + 6) % 7
    return dayOfWeek >= 5
  }

  const selectAllDays = () => setSelectedDays([...plannerDaysArray])
  const selectWeekdays = () => setSelectedDays(plannerDaysArray.filter(day => { 
    const d = (new Date(plannerYear, plannerMonth, day).getDay() + 6) % 7
    return d < 5 
  }))

  const tasks = allTasks.filter(t => t.due_date >= startOfThisMonth)
  const historyTasks = allTasks.filter(t => t.due_date < startOfThisMonth)

  const dashboardTasks = allTasks.filter(t => {
    const d = new Date(t.due_date)
    return d.getFullYear() === dashboardYear && d.getMonth() === dashboardMonth
  })

  useEffect(() => {
    setCalendarFilterDay(null)
  }, [overviewMonth, overviewYear])

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3000)
  }

  // Domyślny koniec każdego szablonu to zawsze 23:59 (koniec dnia)
  useEffect(() => {
    if (taskTemplate && taskTemplate !== 'custom' && TEMPLATES[taskTemplate]) {
      const pad = (n) => String(n).padStart(2, '0')
      setTemplateStart(`${pad(TEMPLATES[taskTemplate].startHour)}:00`)
      setTemplateDue('23:59')
      setTemplateWeight(TEMPLATES[taskTemplate].weight)
    }
  }, [taskTemplate])

  useEffect(() => {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      setPushSupported(true)
      navigator.serviceWorker.ready.then(reg => {
        reg.pushManager.getSubscription().then(sub => {
          if (sub) setIsPushEnabled(true)
        })
      })
    }
  }, [])

  const subscribeToPush = async () => {
    try {
      const reg = await navigator.serviceWorker.ready
      const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY
      
      if (!vapidPublicKey) {
        showToast('Brak klucza VAPID w systemie')
        return
      }
      const convertedVapidKey = urlB64ToUint8Array(vapidPublicKey)
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey
      })

      const { error } = await supabase.from('push_subscriptions').insert([
        { user_id: user.id, subscription: subscription }
      ])

      if (error) {
        console.error(error)
        showToast('Błąd rejestracji w bazie')
      } else {
        setIsPushEnabled(true)
        showToast('Powiadomienia zostały włączone')
      }
    } catch (err) {
      console.error(err)
      if (Notification.permission === 'denied') {
        showToast('Odrzucono zgodę na powiadomienia. Zmień w ustawieniach.')
      } else {
        showToast('Nie udało się włączyć powiadomień')
      }
    }
  }

  const toLocalIsoString = (isoString) => {
    if (!isoString) return ''
    const d = new Date(isoString)
    const pad = (n) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  // Zaktualizowane wyświetlanie godzin (ukrywa sztuczne "- 23:59")
  const formatTaskTime = (startStr, dueStr) => {
    const due = new Date(dueStr)
    const isEndOfDay = due.getHours() === 23 && due.getMinutes() === 59
    const dueDateOnly = due.toLocaleString('pl-PL', { month: '2-digit', day: '2-digit' })
    const dueFormatted = due.toLocaleString('pl-PL', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    
    if (!startStr) return isEndOfDay ? `Termin: ${dueDateOnly} (do końca dnia)` : `Termin: ${dueFormatted}`
    
    const start = new Date(startStr)
    const startTimeOnly = start.toLocaleString('pl-PL', { hour: '2-digit', minute: '2-digit' })
    if (start.getDate() === due.getDate() && start.getMonth() === due.getMonth()) {
       if (isEndOfDay) {
         return `${dueDateOnly}, od ${startTimeOnly}`
       }
       return `${dueDateOnly}, ${startTimeOnly} - ${due.toLocaleString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`
    }
    return `Od: ${start.toLocaleString('pl-PL', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })} Do: ${dueFormatted}`
  }

  const formatFutureTime = (dateStr) => {
    const d = new Date(dateStr)
    if (d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
        return `dzisiaj o ${d.toLocaleString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`
    }
    return `${d.toLocaleString('pl-PL', { day: '2-digit', month: '2-digit' })} o ${d.toLocaleString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`
  }

  const isTaskToday = (dateStr) => {
    const d = new Date(dateStr)
    return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }

  const groupTasksByMonth = (tasksToGroup) => {
    const groups = {}
    tasksToGroup.forEach(t => {
      const d = new Date(t.due_date)
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
      if (!groups[key]) groups[key] = { label: d.toLocaleString('pl-PL', { month: 'long', year: 'numeric' }), tasks: [] }
      groups[key].tasks.push(t)
    })
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0])) 
  }

  const calculateStats = (teenId, taskList, evalYear, evalMonth) => {
    const teenTasks = taskList.filter(t => t.assignee_id === teenId)
    const baseTasks = teenTasks.filter(t => t.reward === 0)
    const extraTasks = teenTasks.filter(t => t.reward > 0 && t.status === 'approved')

    const currentTime = new Date()
    const evaluatedBaseTasks = baseTasks.filter(t => t.status !== 'pending' || new Date(t.due_date) < currentTime)

    const maxPoints = evaluatedBaseTasks.reduce((s, t) => s + t.weight, 0)
    const earnedPoints = evaluatedBaseTasks.filter(t => t.status === 'approved').reduce((s, t) => s + t.weight, 0)
    
    const successRate = maxPoints === 0 ? 100 : Math.round((earnedPoints / maxPoints) * 100)
    
    const teenProfile = teens.find(t => t.id === teenId) || (user?.id === teenId ? user : null)
    
    const bKey = `${teenId}-${evalYear}-${evalMonth}`
    const baseAllowance = budgets[bKey]?.base !== undefined ? budgets[bKey].base : (teenProfile?.base_allowance || 0)
    const bonusAllowance = budgets[bKey]?.bonus !== undefined ? budgets[bKey].bonus : (teenProfile?.bonus_allowance || 0)
    
    const currentBaseEarned = baseAllowance * (successRate / 100)
    const hasBonus = successRate > 90
    const extraEarned = extraTasks.reduce((s, t) => s + t.reward, 0)
    const totalPayout = currentBaseEarned + (hasBonus ? bonusAllowance : 0) + extraEarned

    return { successRate, maxPoints, earnedPoints, currentBaseEarned, hasBonus, bonusAllowance, extraEarned, totalPayout }
  }

  const fetchTeens = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('role', 'teen')
    if (data) {
      setTeens(data)
      if (data.length > 0 && assigneeId === '') setAssigneeId(data[0].id)
    }
  }

  const fetchTasks = async () => {
    const { data } = await supabase.from('monthly_tasks').select('*, profiles(name)').order('due_date', { ascending: true }).limit(1000)
    if (data) setAllTasks(data)
  }

  const fetchBudgets = async () => {
    const { data } = await supabase.from('monthly_budgets').select('*')
    if (data) {
      const budgetMap = {}
      data.forEach(b => {
        budgetMap[`${b.teen_id}-${b.year}-${b.month}`] = { base: b.base_allowance, bonus: b.bonus_allowance }
      })
      setBudgets(budgetMap)
    }
  }

  useEffect(() => {
    const restoreSession = async () => {
      const savedId = localStorage.getItem('wspolnydom_user_id')
      if (savedId) {
        const { data } = await supabase.from('profiles').select('*').eq('id', savedId).single()
        if (data) {
          setUser(data)
          fetchTeens()
          fetchTasks()
          fetchBudgets()
        }
      }
      setIsSessionLoading(false)
    }
    restoreSession()
  }, [])

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    const { data, error } = await supabase.from('profiles').select('*').eq('pin', pin).single()
    if (error || !data) {
      setError('Nieprawidłowy PIN')
    } else {
      setUser(data)
      localStorage.setItem('wspolnydom_user_id', data.id)
      fetchTeens()
      fetchTasks()
      fetchBudgets()
    }
  }

  // Automatyczne ustawianie końca dnia (23:59) przy wyborze daty startu dla zadań własnych
  const handleStartDateChange = (val) => {
    setStartDate(val)
    if (val && !dueDate) {
      const datePart = val.split('T')[0]
      setDueDate(`${datePart}T23:59`)
    }
  }

  const handleSaveTask = async (e) => {
    e.preventDefault()
    if (editingTaskId || taskTemplate === 'custom' || taskMode === 'extra') {
      if (!customTitle || !dueDate) return alert('Wypełnij nazwę i termin.')
      const isExtra = taskMode === 'extra' || (editingTaskId && customWeight === 0)
      const payload = {
        title: customTitle,
        assignee_id: assigneeId === 'all' ? null : assigneeId,
        weight: isExtra ? 0 : parseInt(customWeight),
        reward: isExtra ? parseFloat(bountyReward) : 0,
        start_date: startDate ? new Date(startDate).toISOString() : null,
        due_date: new Date(dueDate).toISOString()
      }

      if (editingTaskId) {
        // Jeśli przesuwamy termin zadania w przyszłość, odblokowujemy je z powrotem na "pending"
        if (new Date(dueDate) > new Date()) {
          payload.status = 'pending'
          payload.push_deadline_sent = false
        }
        await supabase.from('monthly_tasks').update(payload).eq('id', editingTaskId)
      } else {
        payload.status = 'pending'
        await supabase.from('monthly_tasks').insert([payload])
      }
    } else {
      if (selectedDays.length === 0) return alert('Zaznacz dni w kalendarzu.')
      const t = TEMPLATES[taskTemplate]
      
      const [startH, startM] = templateStart.split(':').map(Number)
      const [dueH, dueM] = templateDue.split(':').map(Number)

      const inserts = selectedDays.map(day => ({
        title: t.title, 
        assignee_id: assigneeId, 
        weight: parseInt(templateWeight), 
        reward: 0,
        start_date: new Date(plannerYear, plannerMonth, day, startH, startM, 0).toISOString(),
        due_date: new Date(plannerYear, plannerMonth, day, dueH, dueM, 0).toISOString(), 
        status: 'pending'
      }))
      await supabase.from('monthly_tasks').insert(inserts)
    }
    resetForm()
    fetchTasks()
    showToast('Zapisano pomyślnie')
  }

  const resetForm = () => {
    setTaskTemplate('dog_morning')
    setCustomTitle('')
    setStartDate('')
    setDueDate('')
    setEditingTaskId(null)
    setSelectedDays([])
    setPlannerMonthOffset(0)
    setAssigneeId(teens.length > 0 ? teens[0].id : '')
    setIsPlannerOpen(false)
  }

  const handleEditClick = (task) => {
    setEditingTaskId(task.id)
    setTaskMode(task.reward > 0 ? 'extra' : 'base')
    setTaskTemplate('custom') 
    setCustomTitle(task.title)
    setAssigneeId(task.assignee_id || 'all')
    setCustomWeight(task.weight)
    setBountyReward(task.reward || 10)
    setStartDate(toLocalIsoString(task.start_date))
    setDueDate(toLocalIsoString(task.due_date))
    setIsPlannerOpen(true)
  }

  const handleDeleteTask = async (id) => {
    if (confirm('Usunąć zadanie?')) {
      await supabase.from('monthly_tasks').delete().eq('id', id)
      fetchTasks()
    }
  }

  const toggleDay = (day) => setSelectedDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day])

  const handleTeenAction = async (taskId, newStatus) => {
    await supabase.from('monthly_tasks').update({ status: newStatus, completed_at: newStatus === 'waiting_approval' ? new Date() : null }).eq('id', taskId)
    fetchTasks()
    if (newStatus === 'waiting_approval') showToast('Przekazano do akceptacji')
  }

  const handleClaimBounty = async (taskId) => {
    await supabase.from('monthly_tasks').update({ assignee_id: user.id }).eq('id', taskId)
    fetchTasks()
    showToast('Zadanie przypisane do Ciebie')
  }

  const handleParentApproval = async (taskId, status) => {
    await supabase.from('monthly_tasks').update({ status }).eq('id', taskId)
    fetchTasks()
    if (status === 'approved') showToast('Zadanie zatwierdzone')
  }

  const handleBudgetChange = (teen, field, value) => {
    const bKey = `${teen.id}-${overviewYear}-${overviewMonth}`
    setBudgets(prev => {
      const existing = prev[bKey] || { base: teen.base_allowance, bonus: teen.bonus_allowance }
      return { ...prev, [bKey]: { ...existing, [field]: value } }
    })
  }

  const handleSaveBudgets = async () => {
    const upserts = teens.map(teen => {
      const bKey = `${teen.id}-${overviewYear}-${overviewMonth}`
      return {
        teen_id: teen.id,
        year: overviewYear,
        month: overviewMonth,
        base_allowance: parseFloat(budgets[bKey]?.base ?? teen.base_allowance) || 0,
        bonus_allowance: parseFloat(budgets[bKey]?.bonus ?? teen.bonus_allowance) || 0
      }
    })
    
    const { error } = await supabase.from('monthly_budgets').upsert(upserts, { onConflict: 'teen_id,year,month' })
    if (error) {
      console.error(error)
      showToast('Błąd zapisu budżetów')
    } else {
      showToast('Zapisano budżet na wybrany miesiąc')
      fetchBudgets()
    }
  }

  const handleStatsClick = () => {
    setTeenTab('active')
    setTeenFilterStatus('evaluated')
    showToast('Widzisz zadania wpływające na ocenę')
  }

  const translateStatus = (status) => {
    const labels = { pending: 'Do zrobienia', waiting_approval: 'Czeka', approved: 'Zatwierdzone', failed: 'Niewykonane' }
    return labels[status] || status
  }

  const getStatusClass = (status) => {
    const classes = {
      pending: 'text-[#F7F4EB]/65',
      waiting_approval: 'text-[#F7F4EB]/80',
      approved: 'text-[#F7F4EB]',
      failed: 'text-[#E53E3E]/90'
    }
    return classes[status] || 'text-[#F7F4EB]/65'
  }

  const uniqueTaskTypes = Array.from(new Set(allTasks.map(t => t.title)))

  const overviewTasks = allTasks.filter(t => {
    const d = new Date(t.due_date)
    return d.getFullYear() === overviewYear && d.getMonth() === overviewMonth
  })

  const filteredParentTasks = overviewTasks.filter(t => {
    if (filterTeen !== 'all' && t.assignee_id !== filterTeen) return false
    if (filterStatus !== 'all' && t.status !== filterStatus) return false
    if (filterType !== 'all' && t.title !== filterType) return false
    if (calendarFilterDay !== null) {
      const taskDay = new Date(t.due_date).getDate()
      if (taskDay !== calendarFilterDay) return false
    }
    return true
  })

  const daysWithTasksSet = new Set(
    overviewTasks
      .filter(t => 
        (filterTeen === 'all' || t.assignee_id === filterTeen) && 
        (filterStatus === 'all' || t.status === filterStatus) &&
        (filterType === 'all' || t.title === filterType)
      )
      .map(t => new Date(t.due_date).getDate())
  )

  const HistoryCard = ({ monthKey, data, isParent }) => {
    const isExpanded = expandedMonth === monthKey
    const [expandedArchiveTeen, setExpandedArchiveTeen] = useState(null) 
    const [yStr, mStr] = monthKey.split('-')
    const evalYear = parseInt(yStr)
    const evalMonth = parseInt(mStr) - 1

    return (
      <div className="bg-white/[0.04] backdrop-blur-[20px] border border-white/[0.08] rounded-[24px] p-5 mb-4 transition-all duration-200">
        <div className="flex justify-between items-center cursor-pointer active:scale-[0.98] transition-all duration-200" onClick={() => setExpandedMonth(isExpanded ? null : monthKey)}>
          <div>
            <h3 className="font-bold text-base text-[#F7F4EB] capitalize">{data.label}</h3>
            <p className="text-xs text-[#F7F4EB]/65 mt-1">Wykonane zadania: {data.tasks.filter(t=>t.status==='approved').length} / {data.tasks.length}</p>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase tracking-wider font-bold text-[#F7F4EB]/50">
              {isExpanded ? 'Zwiń' : 'Rozwiń'}
            </span>
          </div>
        </div>
        
        {isExpanded && (
          <div className="mt-5 pt-5 border-t border-white/[0.08] flex flex-col gap-5">
            {isParent ? (
              teens.map(teen => {
                const stats = calculateStats(teen.id, data.tasks, evalYear, evalMonth)
                const isTeenDetailsOpen = expandedArchiveTeen === teen.id
                const teenTasks = data.tasks.filter(t => t.assignee_id === teen.id)

                return (
                  <div key={teen.id} className="border-b border-white/[0.04] last:border-0 pb-4 last:pb-0">
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="font-bold text-sm text-[#F7F4EB]">{teen.name}</span>
                        <div className="text-[10px] text-[#F7F4EB]/65 mt-1">
                          Skuteczność: <span className={stats.hasBonus ? 'text-[#F7F4EB]' : ''}>{stats.successRate}%</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-lg text-[#F7F4EB]">
                          {(stats.totalPayout - stats.extraEarned).toFixed(0)} zł
                        </div>
                        {stats.extraEarned > 0 && (
                          <div className="text-[9px] uppercase tracking-wider font-bold text-[#F7F4EB]/90 bg-white/[0.08] border border-white/[0.05] px-2 py-0.5 rounded-full inline-block">
                            + {stats.extraEarned} zł ekstra
                          </div>
                        )}
                        <button 
                          onClick={() => setExpandedArchiveTeen(isTeenDetailsOpen ? null : teen.id)}
                          className="text-[9px] uppercase tracking-wider font-bold bg-white/[0.06] hover:bg-white/[0.1] text-[#F7F4EB]/80 px-3 py-1.5 rounded-full mt-1.5 block ml-auto transition-all"
                        >
                          {isTeenDetailsOpen ? 'Ukryj listę' : 'Pokaż zadania'}
                        </button>
                      </div>
                    </div>

                    {isTeenDetailsOpen && (
                      <div className="bg-white/[0.02] border border-white/[0.05] rounded-xl p-3 mt-4 max-h-[250px] overflow-y-auto custom-scrollbar">
                        {teenTasks.length === 0 ? (
                          <p className="text-xs text-[#F7F4EB]/50 py-1 text-center">Brak zadań w tym miesiącu.</p>
                        ) : (
                          [...teenTasks].sort((a,b) => new Date(a.due_date) - new Date(b.due_date)).map(t => (
                            <div key={t.id} className="flex justify-between items-center py-2 border-b border-white/[0.04] last:border-0">
                              <div className="flex-1 pr-2">
                                <p className="text-[11px] font-semibold text-[#F7F4EB] leading-tight">{t.title}</p>
                                <p className="text-[9px] text-[#F7F4EB]/50 mt-0.5">{new Date(t.due_date).toLocaleDateString('pl-PL')}</p>
                              </div>
                              <div className="text-right min-w-[70px]">
                                <span className={`text-[10px] font-bold ${getStatusClass(t.status)}`}>{translateStatus(t.status)}</span>
                                {t.reward > 0 && <span className="block text-[9px] font-medium text-[#F7F4EB] mt-0.5">+{t.reward} zł</span>}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )
              })
            ) : (
              (() => {
                const stats = calculateStats(user.id, data.tasks, evalYear, evalMonth)
                return (
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs text-[#F7F4EB]/65 uppercase tracking-wide">Suma zarobków</span>
                      <div className="text-right">
                        <span className="font-bold text-xl text-[#F7F4EB] block">
                          {(stats.totalPayout - stats.extraEarned).toFixed(0)} zł
                        </span>
                        {stats.extraEarned > 0 && (
                          <div className="text-[9px] uppercase tracking-wider font-bold text-[#F7F4EB]/90 bg-white/[0.08] border border-white/[0.05] px-2 py-0.5 rounded-full inline-block mt-0.5">
                            + {stats.extraEarned} zł ekstra
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-between text-xs text-[#F7F4EB]/65 mb-2">
                      <span>Baza + Bonus</span>
                      <span className="text-[#F7F4EB]">{stats.currentBaseEarned.toFixed(0)} zł {stats.hasBonus ? `+ ${stats.bonusAllowance} zł` : ''}</span>
                    </div>
                    <div className="flex justify-between text-xs text-[#F7F4EB]/65 mb-6">
                      <span>Zadania ekstra</span>
                      <span className="text-[#F7F4EB]">+{stats.extraEarned} zł</span>
                    </div>
                    <h4 className="text-[10px] font-bold text-[#F7F4EB]/50 uppercase tracking-widest mb-3">Zadania</h4>
                    <div className="flex flex-col">
                      {data.tasks.filter(t => t.assignee_id === user.id).map(task => (
                        <div key={task.id} className="flex justify-between items-center py-3 border-b border-white/[0.06] last:border-0">
                          <div>
                            <p className="text-sm font-semibold text-[#F7F4EB]">{task.title}</p>
                            <p className="text-[10px] text-[#F7F4EB]/65 mt-1">{new Date(task.due_date).toLocaleDateString()}</p>
                          </div>
                          <div className="text-right">
                            <span className={`text-[11px] font-medium ${getStatusClass(task.status)}`}>{translateStatus(task.status)}</span>
                            {task.reward > 0 && <p className="text-[10px] text-[#F7F4EB] mt-0.5">+{task.reward} zł</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })()
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <style>{`
        ::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        ::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.02);
        }
        ::-webkit-scrollbar-thumb {
          background: rgba(247, 244, 235, 0.15);
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(247, 244, 235, 0.3);
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      <div className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none">
        <div className="absolute inset-[-10%] bg-[url('/bg-bubbles.jpeg')] bg-cover bg-center bg-fixed blur-[12px] opacity-80 transition-all duration-500 scale-110"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#120816]/60 to-[#120816]/95"></div>
      </div>

      <div className="min-h-screen text-[#F7F4EB] pb-12 font-sans relative z-0">
        {toastMessage && (
          <div className="fixed top-8 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none transition-all duration-300">
            <div className="bg-[#120816]/80 backdrop-blur-[20px] border border-white/[0.12] text-[#F7F4EB] px-6 py-3 rounded-full shadow-2xl text-xs font-bold text-center w-auto max-w-sm">
              {toastMessage}
            </div>
          </div>
        )}

        {isSessionLoading ? (
          <div className="min-h-screen flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-[#F7F4EB]/20 border-t-[#F7F4EB] rounded-full animate-spin"></div>
          </div>
        ) : !user ? (
          <div className="min-h-screen flex flex-col items-center justify-center p-4">
            <h1 className="text-3xl font-bold mb-10 tracking-widest text-[#F7F4EB] uppercase">
              Wspólny Dom
            </h1>
            <form onSubmit={handleLogin} className="flex flex-col gap-6 w-full max-w-xs bg-white/[0.06] backdrop-blur-[20px] border border-white/[0.12] p-8 rounded-[24px] shadow-2xl">
              <div className="text-center">
                <p className="text-xs text-[#F7F4EB]/65 font-bold tracking-widest uppercase mb-3">Wprowadź PIN</p>
                <input 
                  type="password" 
                  inputMode="numeric" 
                  pattern="[0-9]*"
                  maxLength={4} 
                  value={pin} 
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} 
                  placeholder="••••" 
                  className="w-full bg-white/[0.04] border border-white/[0.08] text-[#F7F4EB] placeholder-[#F7F4EB]/30 p-4 rounded-2xl text-center text-4xl tracking-[0.5em] focus:outline-none focus:border-white/[0.2] focus:bg-white/[0.08] transition-all duration-200 font-mono" 
                />
              </div>

              <button 
                type="submit" 
                disabled={pin.length < 4}
                className={`w-full p-4 rounded-[16px] font-bold text-sm tracking-wide transition-all duration-200 uppercase ${
                  pin.length === 4 
                    ? 'bg-white/[0.15] hover:bg-white/[0.2] text-[#F7F4EB] border border-white/[0.12] active:scale-[0.97]' 
                    : 'bg-white/[0.03] text-[#F7F4EB]/30 border border-white/[0.05] cursor-not-allowed'
                }`}
              >
                Wejdź
              </button>
              {error && <p className="text-[#F7F4EB]/70 text-center text-xs font-semibold">{error}</p>}
            </form>
          </div>
        ) : (
          <>
            <div className="px-6 py-5 flex justify-between items-center sticky top-0 z-40 bg-white/[0.02] backdrop-blur-[20px] border-b border-white/[0.08]">
              <div>
                <h1 className="text-sm font-bold tracking-widest uppercase text-[#F7F4EB]">
                  {user.role === 'parent' ? 'Panel Rodzica' : `Cześć, ${user.name}`}
                </h1>
                <p className="text-[10px] text-[#F7F4EB]/65 font-medium tracking-widest mt-1">{currentMonthName}</p>
              </div>
              <button 
                onClick={() => { 
                  setUser(null); 
                  setPin(''); 
                  localStorage.removeItem('wspolnydom_user_id');
                }} 
                className="text-[10px] uppercase tracking-widest font-bold text-[#F7F4EB]/80 bg-white/[0.06] hover:bg-white/[0.1] px-4 py-2 rounded-full transition-all duration-200 active:scale-95 border border-white/[0.08]"
              >
                Wyloguj
              </button>
            </div>

            <div className="p-4 max-w-md mx-auto mt-2">
              {user.role === 'parent' ? (
                <>
                  <div className="flex bg-white/[0.04] p-1 rounded-2xl mb-6 border border-white/[0.08]">
                    <button onClick={() => setParentTab('dashboard')} className={`flex-1 py-2.5 text-[11px] uppercase tracking-wider font-bold rounded-[14px] transition-all duration-200 ${parentTab === 'dashboard' ? 'bg-white/[0.12] text-[#F7F4EB] shadow-sm backdrop-blur-md' : 'text-[#F7F4EB]/60 hover:bg-white/[0.05]'}`}>Pulpit</button>
                    <button onClick={() => setParentTab('tasks')} className={`flex-1 py-2.5 text-[11px] uppercase tracking-wider font-bold rounded-[14px] transition-all duration-200 ${parentTab === 'tasks' ? 'bg-white/[0.12] text-[#F7F4EB] shadow-sm backdrop-blur-md' : 'text-[#F7F4EB]/60 hover:bg-white/[0.05]'}`}>Planowanie</button>
                    <button onClick={() => setParentTab('archive')} className={`flex-1 py-2.5 text-[11px] uppercase tracking-wider font-bold rounded-[14px] transition-all duration-200 ${parentTab === 'archive' ? 'bg-white/[0.12] text-[#F7F4EB] shadow-sm backdrop-blur-md' : 'text-[#F7F4EB]/60 hover:bg-white/[0.05]'}`}>Archiwum</button>
                  </div>

                  {parentTab === 'dashboard' && (
                    <div className="transition-opacity duration-300">
                      
                      <div className="flex justify-between items-center mb-4 px-2">
                        <h2 className="font-bold text-[#F7F4EB] text-[11px] tracking-widest uppercase">Pulpit dla:</h2>
                        <div className="flex gap-2 w-[65%]">
                          <div className="flex-[3]">
                            <CustomSelect 
                              size="small"
                              value={dashboardMonth} 
                              onChange={(val) => setDashboardMonth(parseInt(val))}
                              options={MONTH_NAMES.map((name, i) => ({ value: i, label: name }))}
                            />
                          </div>
                          <div className="flex-[2]">
                            <CustomSelect 
                              size="small"
                              value={dashboardYear} 
                              onChange={(val) => setDashboardYear(parseInt(val))}
                              options={yearsOptions}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-4 mb-6">
                        {teens.map(teen => {
                          const stats = calculateStats(teen.id, dashboardTasks, dashboardYear, dashboardMonth)
                          const isExpanded = expandedTeenId === teen.id
                          
                          const teenBaseTasks = dashboardTasks.filter(t => t.assignee_id === teen.id && t.reward === 0)
                          const teenAdHoc = dashboardTasks.filter(t => t.assignee_id === teen.id && t.reward > 0)
                          
                          const evaluatedTasks = teenBaseTasks.filter(t => t.status !== 'pending' || new Date(t.due_date) < now)
                          const futureTasks = teenBaseTasks.filter(t => t.status === 'pending' && new Date(t.due_date) >= now)
                          
                          const isDetailsExpanded = expandedDetailsTeenId === teen.id

                          const endOfToday = new Date()
                          endOfToday.setHours(23, 59, 59, 999)

                          const totalMonthPoints = teenBaseTasks.reduce((s, t) => s + t.weight, 0)
                          const earnedPoints = teenBaseTasks.filter(t => t.status === 'approved').reduce((s, t) => s + t.weight, 0)
                          const possibleToDatePoints = teenBaseTasks.filter(t => new Date(t.due_date) <= endOfToday).reduce((s, t) => s + t.weight, 0)
                          const remainingPoints = teenBaseTasks.filter(t => t.status === 'pending' || t.status === 'waiting_approval').reduce((s, t) => s + t.weight, 0)

                          const futureBreakdown = {}
                          futureTasks.forEach(t => {
                            if (!futureBreakdown[t.title]) futureBreakdown[t.title] = { plannedTasks: 0, plannedPoints: 0, weight: t.weight }
                            futureBreakdown[t.title].plannedTasks += 1
                            futureBreakdown[t.title].plannedPoints += t.weight
                          })

                          const evaluatedBreakdown = {}
                          evaluatedTasks.forEach(t => {
                            if (!evaluatedBreakdown[t.title]) evaluatedBreakdown[t.title] = { totalTasks: 0, approvedTasks: 0, totalPoints: 0, earnedPoints: 0, weight: t.weight }
                            evaluatedBreakdown[t.title].totalTasks += 1
                            evaluatedBreakdown[t.title].totalPoints += t.weight
                            if (t.status === 'approved') {
                              evaluatedBreakdown[t.title].approvedTasks += 1
                              evaluatedBreakdown[t.title].earnedPoints += t.weight
                            }
                          })

                          return (
                            <div key={teen.id} className="bg-white/[0.06] backdrop-blur-[20px] border border-white/[0.12] rounded-[24px] shadow-lg overflow-hidden transition-all duration-200">
                              <div 
                                onClick={() => setExpandedTeenId(isExpanded ? null : teen.id)}
                                className="p-6 cursor-pointer flex justify-between items-center active:scale-[0.99] transition-transform"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h2 className="font-bold text-base text-[#F7F4EB]">{teen.name}</h2>
                                    <span className="text-[9px] uppercase tracking-widest text-[#F7F4EB]/50 bg-white/[0.05] px-2 py-0.5 rounded-full">
                                      {isExpanded ? 'Zwiń' : 'Szczegóły'}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[#F7F4EB]/65 mt-1">Obecna Skuteczność: <span className="font-bold text-[#F7F4EB]">{stats.successRate}%</span></p>
                                </div>
                                <div className="text-right">
                                  <div className="text-2xl font-bold text-[#F7F4EB]">
                                    {(stats.totalPayout - stats.extraEarned).toFixed(0)} zł
                                  </div>
                                  {stats.extraEarned > 0 && (
                                    <div className="text-[9px] uppercase tracking-wider font-bold text-[#F7F4EB]/90 bg-white/[0.08] border border-white/[0.05] px-2 py-0.5 rounded-full mt-1 inline-block">
                                      + {stats.extraEarned} zł ekstra
                                    </div>
                                  )}
                                </div>
                              </div>

                              {isExpanded && (
                                <div className="px-6 pb-6 pt-2 border-t border-white/[0.08] flex flex-col gap-6">
                                  
                                  <div className="bg-white/[0.02] border border-white/[0.05] rounded-xl p-4">
                                    <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-xs">
                                      <div>
                                        <p className="text-[9px] text-[#F7F4EB]/50 uppercase tracking-wider leading-tight mb-1">Do zdobycia (cały miesiąc)</p>
                                        <p className="font-bold text-[#F7F4EB] text-sm">{totalMonthPoints} pkt</p>
                                      </div>
                                      <div>
                                        <p className="text-[9px] text-[#F7F4EB]/50 uppercase tracking-wider leading-tight mb-1">Do zdobycia (do dzisiaj)</p>
                                        <p className="font-bold text-[#F7F4EB] text-sm">{possibleToDatePoints} pkt</p>
                                      </div>
                                      <div>
                                        <p className="text-[9px] text-[#F7F4EB]/50 uppercase tracking-wider leading-tight mb-1">Zdobyte dotychczas</p>
                                        <p className="font-bold text-[#F7F4EB] text-sm">{earnedPoints} pkt</p>
                                      </div>
                                      <div>
                                        <p className="text-[9px] text-[#F7F4EB]/50 uppercase tracking-wider leading-tight mb-1">Zostało do zdobycia</p>
                                        <p className="font-bold text-[#F7F4EB] text-sm">{remainingPoints} pkt</p>
                                      </div>
                                    </div>
                                  </div>

                                  <div>
                                    <div className="flex justify-between items-end mb-3">
                                      <div>
                                        <h3 className="text-[10px] uppercase tracking-widest font-bold text-[#F7F4EB]/90">Wpływające na wynik (%)</h3>
                                        <p className="text-[9px] text-[#F7F4EB]/50 mt-0.5">Zadania przeterminowane lub zakończone</p>
                                      </div>
                                      <button 
                                        onClick={() => setExpandedDetailsTeenId(isDetailsExpanded ? null : teen.id)}
                                        className="text-[9px] uppercase tracking-wider font-bold bg-white/[0.08] hover:bg-white/[0.15] text-[#F7F4EB]/80 px-3 py-1.5 rounded-full transition-all"
                                      >
                                        {isDetailsExpanded ? 'Ukryj Listę' : 'Pokaż Listę'}
                                      </button>
                                    </div>

                                    {!isDetailsExpanded ? (
                                      Object.keys(evaluatedBreakdown).length === 0 ? (
                                        <p className="text-xs text-[#F7F4EB]/50 py-1">Brak zadań wpływających na wynik w tym miesiącu.</p>
                                      ) : (
                                        <div className="flex flex-col gap-2">
                                          {Object.entries(evaluatedBreakdown).map(([title, item]) => (
                                            <div key={title} className="flex justify-between items-center py-2 border-b border-white/[0.04] last:border-0">
                                              <div>
                                                <p className="text-xs font-semibold text-[#F7F4EB]">{title}</p>
                                                <p className="text-[10px] text-[#F7F4EB]/60 mt-0.5">Wykonanie: {item.approvedTasks} / {item.totalTasks} szt.</p>
                                              </div>
                                              <div className="text-right">
                                                <span className="text-xs font-bold text-[#F7F4EB]">{item.earnedPoints} / {item.totalPoints}</span>
                                                <span className="text-[10px] text-[#F7F4EB]/50 block">pkt</span>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )
                                    ) : (
                                      <div className="bg-white/[0.02] border border-white/[0.05] rounded-xl p-3 max-h-[300px] overflow-y-auto custom-scrollbar">
                                        {evaluatedTasks.length === 0 ? (
                                           <p className="text-xs text-[#F7F4EB]/50 py-1 text-center">Brak zadań w tej grupie.</p>
                                        ) : (
                                          [...evaluatedTasks].sort((a,b) => new Date(a.due_date) - new Date(b.due_date)).map(t => (
                                            <div key={t.id} className="flex justify-between items-center py-2 border-b border-white/[0.04] last:border-0">
                                              <div className="flex-1 pr-2">
                                                <p className="text-[11px] font-semibold text-[#F7F4EB] leading-tight">{t.title}</p>
                                                <p className="text-[9px] text-[#F7F4EB]/50 mt-0.5">{new Date(t.due_date).toLocaleDateString('pl-PL')}</p>
                                              </div>
                                              <div className="flex items-center gap-2">
                                                <span className={`text-[10px] font-bold ${getStatusClass(t.status)}`}>{translateStatus(t.status)}</span>
                                                {t.status !== 'approved' && (
                                                  <button 
                                                    onClick={() => handleParentApproval(t.id, 'approved')}
                                                    className="bg-white/[0.1] hover:bg-white/[0.2] text-[#F7F4EB] text-[10px] px-2 py-1 rounded-md font-bold transition-all"
                                                    title="Zatwierdź ręcznie"
                                                  >
                                                    ✓
                                                  </button>
                                                )}
                                              </div>
                                            </div>
                                          ))
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  <div className="pt-4 border-t border-white/[0.06]">
                                    <h3 className="text-[10px] uppercase tracking-widest font-bold text-[#F7F4EB]/50 mb-3">Zadania zaplanowane (Później)</h3>
                                    {Object.keys(futureBreakdown).length === 0 ? (
                                      <p className="text-xs text-[#F7F4EB]/50 py-1">Brak zadań na resztę miesiąca.</p>
                                    ) : (
                                      <div className="flex flex-col gap-2">
                                        {Object.entries(futureBreakdown).map(([title, item]) => (
                                          <div key={title} className="flex justify-between items-center py-1 text-xs border-b border-white/[0.04] last:border-0">
                                            <div>
                                              <span className="text-[#F7F4EB]/80 font-medium">{title}</span>
                                              <span className="text-[9px] text-[#F7F4EB]/40 ml-2">({item.plannedTasks} szt.)</span>
                                            </div>
                                            <span className="font-semibold text-[#F7F4EB]">{item.plannedPoints} pkt</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  <div className="pt-4 border-t border-white/[0.06]">
                                    <h3 className="text-[10px] uppercase tracking-widest font-bold text-[#F7F4EB]/50 mb-2">Zadania Ad-hoc (Giełda)</h3>
                                    {teenAdHoc.length === 0 ? (
                                      <p className="text-xs text-[#F7F4EB]/50 py-1">Brak podjętych zadań ekstra.</p>
                                    ) : (
                                      <div className="flex flex-col gap-1.5">
                                        {teenAdHoc.map(t => (
                                          <div key={t.id} className="flex justify-between items-center py-1.5 text-xs">
                                            <span className="text-[#F7F4EB]/80">{t.title}</span>
                                            <span className="font-semibold text-[#F7F4EB]">+{t.reward} zł ({translateStatus(t.status)})</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>

                      <div className="bg-white/[0.06] backdrop-blur-[20px] border border-white/[0.12] p-6 rounded-[24px] shadow-lg mb-6">
                        
                        <div className="flex justify-between items-center mb-5">
                          <h2 className="font-bold text-[#F7F4EB] text-[11px] tracking-widest uppercase">Budżety na miesiąc:</h2>
                        </div>
                        <div className="flex gap-2 w-full mb-5">
                            <div className="flex-[3]">
                              <CustomSelect 
                                size="small"
                                value={overviewMonth} 
                                onChange={(val) => setOverviewMonth(parseInt(val))}
                                options={MONTH_NAMES.map((name, i) => ({ value: i, label: name }))}
                              />
                            </div>
                            <div className="flex-[2]">
                              <CustomSelect 
                                size="small"
                                value={overviewYear} 
                                onChange={(val) => setOverviewYear(parseInt(val))}
                                options={yearsOptions}
                              />
                            </div>
                        </div>
                        
                        <div className="flex flex-col gap-5">
                          {teens.map(teen => {
                            const bKey = `${teen.id}-${overviewYear}-${overviewMonth}`
                            const currentBase = budgets[bKey]?.base !== undefined ? budgets[bKey].base : teen.base_allowance
                            const currentBonus = budgets[bKey]?.bonus !== undefined ? budgets[bKey].bonus : teen.bonus_allowance

                            return (
                              <div key={teen.id} className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="text-[10px] uppercase tracking-wide text-[#F7F4EB]/65 mb-2 block">{teen.name} - Baza (zł)</label>
                                  <input type="number" value={currentBase} onChange={e => handleBudgetChange(teen, 'base', e.target.value)} className="w-full bg-white/[0.04] border border-white/[0.08] text-[#F7F4EB] rounded-xl p-3 text-sm focus:outline-none focus:border-white/[0.2] transition-colors" />
                                </div>
                                <div>
                                  <label className="text-[10px] uppercase tracking-wide text-[#F7F4EB]/65 mb-2 block">Bonus &gt;90%</label>
                                  <input type="number" value={currentBonus} onChange={e => handleBudgetChange(teen, 'bonus', e.target.value)} className="w-full bg-white/[0.04] border border-white/[0.08] text-[#F7F4EB] rounded-xl p-3 text-sm focus:outline-none focus:border-white/[0.2] transition-colors" />
                                </div>
                              </div>
                            )
                          })}
                          <button onClick={handleSaveBudgets} className="w-full bg-white/[0.1] border border-white/[0.12] hover:bg-white/[0.15] text-[#F7F4EB] text-[11px] uppercase tracking-widest py-4 rounded-[16px] font-bold active:scale-[0.97] transition-all duration-200 mt-2">Zapisz na ten miesiąc</button>
                        </div>
                      </div>

                      <div className="bg-white/[0.06] backdrop-blur-[20px] border border-white/[0.12] p-6 rounded-[24px] shadow-lg mb-6">
                        <h2 className="font-bold text-[#F7F4EB] mb-4 text-[11px] tracking-widest uppercase flex justify-between items-center">
                          Oczekujące na zatwierdzenie
                          <span className="bg-white/[0.1] text-[#F7F4EB] text-[10px] px-2 py-1 rounded-lg">{allTasks.filter(t => t.status === 'waiting_approval').length}</span>
                        </h2>
                        <div className="flex flex-col">
                          {allTasks.filter(t => t.status === 'waiting_approval').map(task => (
                            <div key={task.id} className="flex justify-between items-center py-4 border-b border-white/[0.08] last:border-0">
                              <div>
                                <p className="font-semibold text-sm text-[#F7F4EB]">{task.title} <span className="text-xs text-[#F7F4EB]/50 font-normal">({task.profiles?.name || 'Ktoś'})</span></p>
                                <p className="text-[10px] text-[#F7F4EB]/65 mt-1">{formatTaskTime(task.start_date, task.due_date)}</p>
                                {task.reward > 0 && <span className="text-[10px] font-medium text-[#F7F4EB] mt-1 inline-block">Ekstra: {task.reward} zł</span>}
                              </div>
                              <div className="flex gap-2">
                                <button onClick={() => handleParentApproval(task.id, 'approved')} className="bg-white/[0.1] hover:bg-white/[0.15] border border-white/[0.12] text-[#F7F4EB] text-xs px-4 py-2 rounded-[12px] font-bold active:scale-[0.97] transition-all duration-200">Tak</button>
                                <button onClick={() => handleParentApproval(task.id, 'failed')} className="bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[#F7F4EB]/80 text-xs px-4 py-2 rounded-[12px] font-bold active:scale-[0.97] transition-all duration-200">Nie</button>
                              </div>
                            </div>
                          ))}
                          {allTasks.filter(t => t.status === 'waiting_approval').length === 0 && <p className="text-xs text-[#F7F4EB]/50 text-center py-4">Brak zadań do sprawdzenia.</p>}
                        </div>
                      </div>
                    </div>
                  )}

                  {parentTab === 'tasks' && (
                    <div className="transition-opacity duration-300">
                      <div className="bg-white/[0.06] backdrop-blur-[20px] border border-white/[0.12] rounded-[24px] shadow-lg mb-6 overflow-hidden transition-all duration-200">
                        <div 
                          onClick={() => setIsPlannerOpen(!isPlannerOpen)}
                          className="p-5 flex justify-between items-center cursor-pointer active:scale-[0.99] transition-transform"
                        >
                          <div>
                            <h2 className="font-bold text-[#F7F4EB] text-xs tracking-widest uppercase">
                              {editingTaskId ? 'Edytuj zadanie' : 'Zaplanuj zadania'}
                            </h2>
                            <p className="text-[10px] text-[#F7F4EB]/60 mt-0.5">
                              {isPlannerOpen ? 'Kliknij, aby zwinąć formularz' : 'Kliknij, aby rozwinąć kreator'}
                            </p>
                          </div>
                          <span className="text-xs text-[#F7F4EB]/60 bg-white/[0.06] px-3 py-1.5 rounded-full border border-white/[0.08]">
                            {isPlannerOpen ? 'Zwiń' : '+ Otwórz'}
                          </span>
                        </div>

                        {isPlannerOpen && (
                          <div className="px-6 pb-6 pt-2 border-t border-white/[0.08]">
                            {!editingTaskId && (
                              <div className="flex bg-white/[0.04] p-1 rounded-2xl mb-5 border border-white/[0.08]">
                                <button onClick={() => { setTaskMode('base'); setAssigneeId(teens[0]?.id); }} className={`flex-1 py-2 text-[11px] uppercase tracking-wider font-bold rounded-[14px] transition-all duration-200 ${taskMode === 'base' ? 'bg-white/[0.12] text-[#F7F4EB] shadow-sm backdrop-blur-md' : 'text-[#F7F4EB]/60 hover:bg-white/[0.05]'}`}>Obowiązki</button>
                                <button onClick={() => { setTaskMode('extra'); setAssigneeId('all'); }} className={`flex-1 py-2 text-[11px] uppercase tracking-wider font-bold rounded-[14px] transition-all duration-200 ${taskMode === 'extra' ? 'bg-white/[0.12] text-[#F7F4EB] shadow-sm backdrop-blur-md' : 'text-[#F7F4EB]/60 hover:bg-white/[0.05]'}`}>Ekstra płatne</button>
                              </div>
                            )}

                            <form onSubmit={handleSaveTask} className="flex flex-col gap-5">
                              <div className="flex flex-col gap-4">
                                <CustomSelect 
                                  value={assigneeId} 
                                  onChange={setAssigneeId}
                                  options={[
                                    ...(taskMode === 'extra' ? [{ value: 'all', label: 'Tablica (Giełda)' }] : []),
                                    ...teens.map(t => ({ value: t.id, label: t.name }))
                                  ]}
                                />

                                {taskMode === 'base' && !editingTaskId && (
                                  <CustomSelect 
                                    value={taskTemplate} 
                                    onChange={setTaskTemplate}
                                    options={Object.keys(TEMPLATES).map(key => ({ value: key, label: TEMPLATES[key].title }))}
                                  />
                                )}
                              </div>

                              {(taskTemplate === 'custom' || taskMode === 'extra' || editingTaskId) ? (
                                <div className="flex flex-col gap-4">
                                  <input type="text" placeholder="Opisz zadanie..." value={customTitle} onChange={e => setCustomTitle(e.target.value)} className="bg-white/[0.02] border-b border-white/[0.12] text-[#F7F4EB] placeholder-[#F7F4EB]/40 p-3 text-sm focus:border-white/[0.3] outline-none transition-colors" />
                                  
                                  {taskMode === 'extra' ? (
                                    <div>
                                      <label className="text-[10px] uppercase tracking-wide text-[#F7F4EB]/65 mb-2 block">Nagroda finansowa (zł)</label>
                                      <input type="number" min="1" value={bountyReward} onChange={e => setBountyReward(e.target.value)} className="w-full bg-white/[0.04] border border-white/[0.08] text-[#F7F4EB] p-3 rounded-xl text-sm font-bold outline-none focus:border-white/[0.2] transition-colors" />
                                    </div>
                                  ) : (
                                    <CustomSelect 
                                      value={customWeight} 
                                      onChange={setCustomWeight}
                                      options={[
                                        { value: '1', label: '1 pkt (Niska waga)' },
                                        { value: '2', label: '2 pkt (Średnia waga)' },
                                        { value: '3', label: '3 pkt (Wysoka waga)' }
                                      ]}
                                    />
                                  )}

                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <label className="text-[10px] uppercase tracking-wide text-[#F7F4EB]/65 mb-2 block">Aktywne od</label>
                                      <input type="datetime-local" value={startDate} onChange={e => handleStartDateChange(e.target.value)} className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl p-2.5 text-xs text-[#F7F4EB] outline-none focus:border-white/[0.2] custom-scrollbar" />
                                    </div>
                                    <div>
                                      <label className="text-[10px] uppercase tracking-wide text-[#F7F4EB]/65 mb-2 block">Termin (koniec dnia)</label>
                                      <input type="datetime-local" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl p-2.5 text-xs text-[#F7F4EB] outline-none focus:border-white/[0.2] custom-scrollbar" />
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="bg-white/[0.02] border border-white/[0.05] p-3 rounded-xl flex flex-col gap-3">
                                  <div className="flex justify-between items-center">
                                    <label className="text-[9px] uppercase tracking-widest text-[#F7F4EB]/50">Parametry Szablonu</label>
                                    <span className="text-[9px] text-[#F7F4EB]/50">Czas na odznaczenie: do 23:59</span>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className="text-[10px] text-[#F7F4EB]/65 mb-1.5 block">Aktywne od (powiadomienie)</label>
                                      <input type="time" value={templateStart} onChange={e => setTemplateStart(e.target.value)} className="w-full bg-white/[0.04] border border-white/[0.08] rounded-lg p-2 text-xs text-[#F7F4EB] outline-none" />
                                    </div>
                                    <div>
                                      <label className="text-[10px] text-[#F7F4EB]/65 mb-1.5 block">Waga (pkt)</label>
                                      <input type="number" min="1" max="5" value={templateWeight} onChange={e => setTemplateWeight(e.target.value)} className="w-full bg-white/[0.04] border border-white/[0.08] rounded-lg p-2 text-xs text-[#F7F4EB] outline-none" />
                                    </div>
                                  </div>
                                </div>
                              )}

                              {taskMode === 'base' && taskTemplate !== 'custom' && !editingTaskId && (
                                <div className="mt-2">
                                  <div className="flex justify-between items-center mb-3">
                                    <div className="text-[10px] uppercase tracking-wide text-[#F7F4EB]/65">Wybierz dni realizacji</div>
                                    <div className="flex bg-white/[0.04] p-0.5 rounded-lg border border-white/[0.08]">
                                      <button 
                                        type="button"
                                        onClick={() => { setPlannerMonthOffset(0); setSelectedDays([]); }}
                                        className={`px-3 py-1.5 text-[9px] uppercase tracking-wider font-bold rounded-md transition-all ${plannerMonthOffset === 0 ? 'bg-white/[0.12] text-[#F7F4EB]' : 'text-[#F7F4EB]/50'}`}
                                      >
                                        {currentMonthNameOnly}
                                      </button>
                                      <button 
                                        type="button"
                                        onClick={() => { setPlannerMonthOffset(1); setSelectedDays([]); }}
                                        className={`px-3 py-1.5 text-[9px] uppercase tracking-wider font-bold rounded-md transition-all ${plannerMonthOffset === 1 ? 'bg-white/[0.12] text-[#F7F4EB]' : 'text-[#F7F4EB]/50'}`}
                                      >
                                        {nextMonthNameOnly}
                                      </button>
                                    </div>
                                  </div>
                                  
                                  <div className="grid grid-cols-7 gap-1.5 mb-2 text-center text-[10px] font-bold text-[#F7F4EB]/50">
                                    {WEEKDAYS_SHORT.map((wd, i) => (
                                      <span key={wd} className={i >= 5 ? 'text-[#F7F4EB]/30' : ''}>{wd}</span>
                                    ))}
                                  </div>

                                  <div className="grid grid-cols-7 gap-1.5 mb-4">
                                    {Array.from({ length: plannerFirstDayOffset }).map((_, i) => (
                                      <div key={`offset-${i}`} className="h-9"></div>
                                    ))}
                                    {plannerDaysArray.map(day => {
                                      const isWeekend = isPlannerWeekendDay(day)
                                      const isSelected = selectedDays.includes(day)
                                      return (
                                        <button 
                                          key={day} 
                                          type="button" 
                                          onClick={() => toggleDay(day)} 
                                          className={`h-9 flex items-center justify-center text-xs rounded-xl border font-semibold transition-all duration-200 ${
                                            isSelected 
                                              ? 'bg-white/[0.2] text-[#F7F4EB] border-white/[0.3] shadow-sm' 
                                              : (isWeekend ? 'bg-white/[0.01] text-[#F7F4EB]/35 border-white/[0.03] hover:bg-white/[0.04]' : 'bg-white/[0.03] text-[#F7F4EB]/65 border-white/[0.06] hover:bg-white/[0.08]')
                                          }`}
                                        >
                                          {day}
                                        </button>
                                      )
                                    })}
                                  </div>

                                  <div className="flex gap-3 text-xs">
                                    <button type="button" onClick={selectAllDays} className="bg-white/[0.06] border border-white/[0.08] hover:bg-white/[0.1] text-[#F7F4EB] px-4 py-2 rounded-xl font-medium active:scale-[0.97] transition-all">Wszystkie</button>
                                    <button type="button" onClick={selectWeekdays} className="bg-white/[0.06] border border-white/[0.08] hover:bg-white/[0.1] text-[#F7F4EB] px-4 py-2 rounded-xl font-medium active:scale-[0.97] transition-all">Robocze</button>
                                    <button type="button" onClick={() => setSelectedDays([])} className="text-[#F7F4EB]/40 px-2 py-2 underline text-[11px]">Wyczyść</button>
                                  </div>
                                </div>
                              )}

                              <div className="flex gap-3 mt-4">
                                <button type="submit" className="flex-1 bg-white/[0.12] hover:bg-white/[0.18] border border-white/[0.15] text-[#F7F4EB] p-4 rounded-[16px] font-bold text-[11px] uppercase tracking-widest active:scale-[0.97] transition-all duration-200">
                                  {editingTaskId ? 'Zapisz Zmiany' : (taskMode === 'extra' ? 'Wrzuć na Giełdę' : 'Dodaj Zadania')}
                                </button>
                                {editingTaskId && (
                                  <button type="button" onClick={resetForm} className="bg-white/[0.04] border border-white/[0.08] px-6 rounded-[16px] text-[11px] uppercase tracking-widest font-bold active:scale-[0.97] text-[#F7F4EB]/70 hover:bg-white/[0.08] transition-all">
                                    Anuluj
                                  </button>
                                )}
                              </div>
                            </form>
                          </div>
                        )}
                      </div>

                      <div className="bg-white/[0.06] backdrop-blur-[20px] border border-white/[0.12] p-6 rounded-[24px] shadow-lg">
                        
                        <div className="flex justify-between items-center mb-4">
                          <h2 className="font-bold text-[#F7F4EB] text-[11px] tracking-widest uppercase">Przegląd zadań</h2>
                          {calendarFilterDay !== null && (
                            <button 
                              onClick={() => setCalendarFilterDay(null)} 
                              className="text-[9px] uppercase font-bold text-[#F7F4EB]/70 bg-white/[0.08] hover:bg-white/[0.12] px-3 py-1.5 rounded-full border border-white/[0.08] transition-all"
                            >
                              Cały miesiąc
                            </button>
                          )}
                        </div>

                        <div className="flex flex-col gap-3 mb-5">
                          <div className="flex gap-2 w-full">
                            <div className="flex-[3]">
                              <CustomSelect 
                                size="small"
                                value={overviewMonth} 
                                onChange={(val) => setOverviewMonth(parseInt(val))}
                                options={MONTH_NAMES.map((name, i) => ({ value: i, label: name }))}
                              />
                            </div>
                            <div className="flex-[2]">
                              <CustomSelect 
                                size="small"
                                value={overviewYear} 
                                onChange={(val) => setOverviewYear(parseInt(val))}
                                options={yearsOptions}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <CustomSelect 
                              size="small"
                              value={filterTeen} 
                              onChange={setFilterTeen}
                              options={[
                                { value: 'all', label: 'Wszyscy' },
                                ...teens.map(t => ({ value: t.id, label: t.name }))
                              ]}
                            />
                            <CustomSelect 
                              size="small"
                              value={filterStatus} 
                              onChange={setFilterStatus}
                              options={[
                                { value: 'all', label: 'Statusy' },
                                { value: 'pending', label: 'Do zrobienia' },
                                { value: 'waiting_approval', label: 'Czekają' },
                                { value: 'approved', label: 'Zatwierdzone' },
                                { value: 'failed', label: 'Niewykonane' }
                              ]}
                            />
                          </div>
                          <CustomSelect 
                            size="small"
                            value={filterType} 
                            onChange={setFilterType}
                            options={[
                              { value: 'all', label: 'Wszystkie typy zadań' },
                              ...uniqueTaskTypes.map(type => ({ value: type, label: type }))
                            ]}
                          />
                        </div>

                        <div className="bg-white/[0.03] border border-white/[0.06] p-3 rounded-2xl mb-6">
                          <div className="grid grid-cols-7 gap-1 text-center text-[9px] font-bold text-[#F7F4EB]/40 mb-1.5">
                            {WEEKDAYS_SHORT.map((wd, i) => (
                              <span key={wd} className={i >= 5 ? 'text-[#F7F4EB]/25' : ''}>{wd}</span>
                            ))}
                          </div>

                          <div className="grid grid-cols-7 gap-1">
                            {Array.from({ length: overviewFirstDayOffset }).map((_, i) => (
                              <div key={`cal-offset-${i}`} className="h-8"></div>
                            ))}
                            {overviewDaysArray.map(day => {
                              const hasTasks = daysWithTasksSet.has(day)
                              const isSelected = calendarFilterDay === day
                              const isWeekend = isOverviewWeekendDay(day)

                              return (
                                <button
                                  key={`cal-day-${day}`}
                                  type="button"
                                  onClick={() => setCalendarFilterDay(isSelected ? null : day)}
                                  className={`h-8 flex flex-col items-center justify-center rounded-lg text-xs relative transition-all duration-200 ${
                                    isSelected 
                                      ? 'bg-white/[0.2] text-[#F7F4EB] font-bold border border-white/[0.2]' 
                                      : (isWeekend ? 'text-[#F7F4EB]/40 hover:bg-white/[0.05]' : 'text-[#F7F4EB]/75 hover:bg-white/[0.05]')
                                  }`}
                                >
                                  <span>{day}</span>
                                  {hasTasks && (
                                    <span className={`w-1 h-1 rounded-full mt-0.5 ${isSelected ? 'bg-[#F7F4EB]' : 'bg-[#F7F4EB]/50'}`}></span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        </div>

                        <div className="flex flex-col">
                          {filteredParentTasks.length === 0 ? (
                            <p className="text-xs text-[#F7F4EB]/50 text-center py-6">Brak zadań w wybranym filtrze.</p>
                          ) : (
                            filteredParentTasks.map(task => (
                              <div key={task.id} className="flex justify-between items-center py-4 border-b border-white/[0.08] last:border-0">
                                <div className="flex-1 pr-4">
                                  <p className="font-semibold text-sm text-[#F7F4EB]">{task.title} <span className="font-normal text-[11px] text-[#F7F4EB]/50">({task.assignee_id ? task.profiles?.name : 'Giełda'})</span></p>
                                  <p className="text-[10px] text-[#F7F4EB]/65 mt-1 mb-1.5">{formatTaskTime(task.start_date, task.due_date)}</p>
                                  <span className={`text-[11px] font-medium mr-3 ${getStatusClass(task.status)}`}>{translateStatus(task.status)}</span>
                                  {task.reward > 0 ? (
                                    <span className="text-[11px] font-medium text-[#F7F4EB] inline-block">+{task.reward} zł</span>
                                  ) : (
                                    <span className="text-[11px] font-medium text-[#F7F4EB]/65 inline-block">{task.weight} pkt</span>
                                  )}
                                </div>
                                <div className="flex gap-1.5 items-center">
                                  {task.status !== 'approved' && (
                                    <button 
                                      onClick={() => handleParentApproval(task.id, 'approved')} 
                                      className="text-[#120816] bg-[#F7F4EB] hover:bg-[#F7F4EB]/90 px-2.5 py-2 rounded-[10px] text-xs font-bold transition-all duration-200 active:scale-95"
                                      title="Zatwierdź ręcznie"
                                    >
                                      ✓
                                    </button>
                                  )}
                                  <button onClick={() => handleEditClick(task)} className="text-[#F7F4EB]/80 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] px-2.5 py-2 rounded-[10px] text-xs font-medium transition-all duration-200">Edytuj</button>
                                  <button onClick={() => handleDeleteTask(task.id)} className="text-[#F7F4EB]/60 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] px-2.5 py-2 rounded-[10px] text-xs font-medium transition-all duration-200">Usuń</button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {parentTab === 'archive' && (
                    <div className="transition-opacity duration-300">
                      <h2 className="font-bold text-[#F7F4EB] mb-5 text-[11px] tracking-widest uppercase px-2">Archiwum (12 miesięcy)</h2>
                      {historyTasks.length === 0 ? (
                         <p className="text-sm text-[#F7F4EB]/50 text-center mt-10">Brak starszych danych.</p>
                      ) : (
                        groupTasksByMonth(historyTasks).map(([monthKey, data]) => (
                          <HistoryCard key={monthKey} monthKey={monthKey} data={data} isParent={true} />
                        ))
                      )}
                    </div>
                  )}
                </>
              ) : (
                // --- WIDOK NASTOLATKA ---
                <>
                  {(() => {
                    const currentMonthTasks = allTasks.filter(t => {
                      const d = new Date(t.due_date)
                      return d.getFullYear() === currentYear && d.getMonth() === currentMonth
                    })
                    
                    const stats = calculateStats(user.id, currentMonthTasks, currentYear, currentMonth)
                    const bountyBoardTasks = currentMonthTasks.filter(t => !t.assignee_id && t.status === 'pending')
                    
                    let displayedTeenTasks = currentMonthTasks.filter(t => t.assignee_id === user.id)
                    
                    if (teenFilterStatus === 'evaluated') {
                       displayedTeenTasks = displayedTeenTasks.filter(t => t.reward === 0 && (t.status !== 'pending' || new Date(t.due_date) < now))
                    } else if (teenFilterStatus === 'today') {
                       displayedTeenTasks = displayedTeenTasks.filter(t => isTaskToday(t.due_date))
                    } else if (teenFilterStatus !== 'all') {
                       displayedTeenTasks = displayedTeenTasks.filter(t => t.status === teenFilterStatus)
                    }

                    return (
                      <>
                        {pushSupported && !isPushEnabled && (
                          <div className="bg-white/[0.06] backdrop-blur-[20px] border border-[#F7F4EB]/20 p-5 rounded-[24px] shadow-lg mb-6 flex flex-col gap-3 transition-all">
                            <div>
                              <h3 className="font-bold text-[#F7F4EB] text-xs tracking-widest uppercase">Powiadomienia włączone?</h3>
                              <p className="text-[10px] text-[#F7F4EB]/70 mt-1">Uruchom powiadomienia, żeby aplikacja przypomniała Ci o starcie zadań oraz wieczorem o 20:30.</p>
                            </div>
                            <button 
                              onClick={subscribeToPush} 
                              className="w-full bg-[#F7F4EB]/10 hover:bg-[#F7F4EB]/15 text-[#F7F4EB] border border-[#F7F4EB]/20 font-bold py-3 rounded-[14px] text-[11px] uppercase tracking-widest active:scale-[0.98] transition-all duration-200 mt-1"
                            >
                              Włącz powiadomienia
                            </button>
                          </div>
                        )}

                        <div 
                          onClick={handleStatsClick}
                          className="cursor-pointer bg-white/[0.06] backdrop-blur-[20px] border border-white/[0.12] p-7 rounded-[24px] shadow-lg mb-6 active:scale-[0.98] transition-all duration-200"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h2 className="text-[10px] font-bold text-[#F7F4EB]/65 uppercase tracking-widest">Prognoza wypłaty</h2>
                            <span className="text-[9px] uppercase tracking-widest font-medium bg-white/[0.08] px-2.5 py-1 rounded-full text-[#F7F4EB]/80">Sprawdź ocenę</span>
                          </div>
                          
                          <div className="mb-6 flex flex-col items-start">
                            <div className="text-5xl font-bold text-[#F7F4EB]">
                              {stats.currentBaseEarned.toFixed(0)} <span className="text-2xl font-medium text-[#F7F4EB]/70">zł</span>
                            </div>
                            
                            <div className="flex flex-wrap gap-2 mt-3">
                              {stats.hasBonus ? (
                                <div className="text-[10px] uppercase tracking-wider font-bold text-[#120816] bg-[#F7F4EB] px-3 py-1.5 rounded-full shadow-[0_0_15px_rgba(247,244,235,0.3)] transition-all">
                                  ✨ + {stats.bonusAllowance} zł BONUS
                                </div>
                              ) : (
                                <div className="text-[10px] uppercase tracking-wider font-bold text-[#F7F4EB]/40 bg-white/[0.03] border border-white/[0.06] px-3 py-1.5 rounded-full transition-all">
                                  🔒 + {stats.bonusAllowance} zł BONUS (&gt;90%)
                                </div>
                              )}

                              {stats.extraEarned > 0 && (
                                <div className="text-[10px] uppercase tracking-wider font-bold text-[#F7F4EB]/90 bg-white/[0.08] border border-white/[0.05] px-3 py-1.5 rounded-full transition-all">
                                  + {stats.extraEarned} zł GIEŁDA
                                </div>
                              )}
                            </div>
                          </div>
                          
                          <div className="w-full bg-white/[0.08] rounded-full h-1.5 overflow-hidden">
                            <div className="h-full bg-[#F7F4EB] rounded-full transition-all duration-1000 ease-out" style={{ width: `${Math.min(stats.successRate, 100)}%` }}></div>
                          </div>
                          <div className="flex justify-between text-[10px] uppercase tracking-wide text-[#F7F4EB]/65 mt-3 font-medium">
                            <span>Skuteczność: <span className="text-[#F7F4EB] font-bold">{stats.successRate}%</span></span>
                            <span>Cel bonusu: &gt;90%</span>
                          </div>
                        </div>

                        <div className="flex overflow-x-auto bg-white/[0.04] border border-white/[0.08] p-1 rounded-2xl mb-6 gap-1 hide-scrollbar">
                          <button onClick={() => setTeenTab('active')} className={`flex-1 min-w-[70px] py-2.5 text-[11px] uppercase tracking-wider font-bold rounded-[14px] transition-all duration-200 ${teenTab === 'active' ? 'bg-white/[0.12] text-[#F7F4EB] shadow-sm backdrop-blur-md' : 'text-[#F7F4EB]/60 hover:bg-white/[0.05]'}`}>Zadania</button>
                          <button onClick={() => setTeenTab('bounty')} className={`flex-1 min-w-[70px] py-2.5 text-[11px] uppercase tracking-wider font-bold rounded-[14px] transition-all duration-200 ${teenTab === 'bounty' ? 'bg-white/[0.12] text-[#F7F4EB] shadow-sm backdrop-blur-md' : 'text-[#F7F4EB]/60 hover:bg-white/[0.05]'}`}>
                            Giełda {bountyBoardTasks.length > 0 && <span className="bg-[#F7F4EB] text-[#120816] px-1.5 py-0.5 rounded-full text-[9px] ml-1.5">{bountyBoardTasks.length}</span>}
                          </button>
                          <button onClick={() => setTeenTab('wallet')} className={`flex-1 min-w-[70px] py-2.5 text-[11px] uppercase tracking-wider font-bold rounded-[14px] transition-all duration-200 ${teenTab === 'wallet' ? 'bg-white/[0.12] text-[#F7F4EB] shadow-sm backdrop-blur-md' : 'text-[#F7F4EB]/60 hover:bg-white/[0.05]'}`}>Portfel</button>
                          <button onClick={() => setTeenTab('archive')} className={`flex-1 min-w-[70px] py-2.5 text-[11px] uppercase tracking-wider font-bold rounded-[14px] transition-all duration-200 ${teenTab === 'archive' ? 'bg-white/[0.12] text-[#F7F4EB] shadow-sm backdrop-blur-md' : 'text-[#F7F4EB]/60 hover:bg-white/[0.05]'}`}>Historia</button>
                        </div>

                        {teenTab === 'wallet' && (
                          <div className="bg-white/[0.06] backdrop-blur-[20px] border border-white/[0.12] p-6 rounded-[24px] shadow-lg transition-opacity duration-300">
                            <h2 className="font-bold text-[#F7F4EB] mb-6 tracking-widest text-[11px] uppercase">Rozliczenie miesiąca</h2>
                            <div className="flex flex-col text-sm">
                              <div className="flex justify-between py-4 border-b border-white/[0.06]">
                                <span className="text-[#F7F4EB]/65">Baza (max)</span><span className="font-bold text-[#F7F4EB]">{stats.maxPoints > 0 ? user.base_allowance : 0} zł</span>
                              </div>
                              <div className="flex justify-between py-4 border-b border-white/[0.06]">
                                <span className="text-[#F7F4EB]/65">Z bazy ({stats.successRate}%)</span><span className="font-bold text-[#F7F4EB]">+{stats.currentBaseEarned.toFixed(0)} zł</span>
                              </div>
                              <div className="flex justify-between py-4 border-b border-white/[0.06]">
                                <span className="text-[#F7F4EB]/65">Premia &gt; 90%</span><span className={`font-bold ${stats.hasBonus ? 'text-[#F7F4EB]' : 'text-[#F7F4EB]/40'}`}>{stats.hasBonus ? `+${stats.bonusAllowance} zł` : '0 zł'}</span>
                              </div>
                              <div className="flex justify-between py-4 border-b border-white/[0.06]">
                                <span className="text-[#F7F4EB]/65">Zadania Ekstra (Giełda)</span><span className="font-bold text-[#F7F4EB]">+{stats.extraEarned.toFixed(0)} zł</span>
                              </div>
                              <div className="flex justify-between py-5 mt-2">
                                <span className="font-bold text-[#F7F4EB] uppercase tracking-wider text-xs">Do wypłaty</span><span className="font-bold text-[#F7F4EB] text-xl">{stats.totalPayout.toFixed(0)} zł</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {teenTab === 'bounty' && (
                          <div className="bg-white/[0.06] backdrop-blur-[20px] border border-white/[0.12] p-6 rounded-[24px] shadow-lg transition-opacity duration-300">
                            <h2 className="font-bold text-[#F7F4EB] mb-5 tracking-widest text-[11px] uppercase">Tablica Ogłoszeń</h2>
                            <div className="flex flex-col">
                              {bountyBoardTasks.length === 0 && <p className="text-xs text-[#F7F4EB]/50 text-center py-6">Brak ofert. Zajrzyj później.</p>}
                              {bountyBoardTasks.map(task => (
                                <div key={task.id} className="py-5 border-b border-white/[0.08] last:border-0 flex flex-col gap-4">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <p className="font-bold text-base text-[#F7F4EB]">{task.title}</p>
                                      <p className="text-[10px] text-[#F7F4EB]/65 mt-1">{formatTaskTime(task.start_date, task.due_date)}</p>
                                    </div>
                                    <div className="text-[#F7F4EB] font-bold text-lg">
                                      +{task.reward} zł
                                    </div>
                                  </div>
                                  <button onClick={() => handleClaimBounty(task.id)} className="w-full bg-white/[0.12] hover:bg-white/[0.18] text-[#F7F4EB] border border-white/[0.15] font-bold py-3.5 rounded-[16px] text-[11px] uppercase tracking-widest active:scale-[0.98] transition-all duration-200">
                                    Podejmuję się
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {teenTab === 'active' && (
                          <div className="bg-white/[0.06] backdrop-blur-[20px] border border-white/[0.12] p-6 rounded-[24px] shadow-lg transition-opacity duration-300">
                            <div className="mb-5">
                              <CustomSelect 
                                size="small"
                                value={teenFilterStatus} 
                                onChange={setTeenFilterStatus}
                                options={[
                                  { value: 'today', label: 'Na dzisiaj' },
                                  { value: 'all', label: 'Wszystkie zadania' },
                                  { value: 'evaluated', label: 'Wpływające na wynik (%)' },
                                  { value: 'pending', label: 'Do zrobienia (przyszłe)' },
                                  { value: 'waiting_approval', label: 'Czekają na akceptację' },
                                  { value: 'approved', label: 'Zatwierdzone' },
                                  { value: 'failed', label: 'Niewykonane' }
                                ]}
                              />
                            </div>

                            <div className="flex flex-col">
                              {displayedTeenTasks.length === 0 && <p className="text-xs text-[#F7F4EB]/50 text-center py-6">Brak zadań pasujących do filtra.</p>}
                              {displayedTeenTasks.map(task => {
                                const isFuture = task.start_date ? new Date(task.start_date) > new Date() : false
                                const isBounty = task.reward > 0

                                return (
                                  <div key={task.id} className={`py-4 border-b flex justify-between items-center transition-opacity duration-200 ${isFuture ? 'opacity-50 border-white/[0.04]' : 'border-white/[0.08] last:border-0'}`}>
                                    <div className="flex-1 pr-4">
                                      <p className={`font-semibold text-sm ${isFuture ? 'text-[#F7F4EB]/70' : 'text-[#F7F4EB]'}`}>{task.title}</p>
                                      <p className="text-[10px] text-[#F7F4EB]/65 mt-1 mb-1.5">{formatTaskTime(task.start_date, task.due_date)}</p>
                                      <span className={`text-[11px] font-medium mr-3 ${getStatusClass(task.status)}`}>{translateStatus(task.status)}</span>
                                      {isBounty ? (
                                        <span className="text-[11px] font-medium text-[#F7F4EB] inline-block">+{task.reward} zł</span>
                                      ) : (
                                        <span className="text-[11px] font-medium text-[#F7F4EB]/65 inline-block">{task.weight} pkt</span>
                                      )}
                                    </div>
                                    <div>
                                      {task.status === 'pending' && (
                                        <button 
                                          onClick={() => { if (isFuture) showToast(`Aktywne od: ${formatFutureTime(task.start_date)}`); else handleTeenAction(task.id, 'waiting_approval'); }}
                                          className={`text-[10px] uppercase tracking-widest px-4 py-2.5 rounded-[12px] font-bold transition-all duration-200 ${isFuture ? 'bg-white/[0.04] text-[#F7F4EB]/50 border border-white/[0.08]' : 'bg-white/[0.12] hover:bg-white/[0.18] text-[#F7F4EB] border border-white/[0.15] active:scale-[0.95]'}`}
                                        >
                                          {isFuture ? 'Za wcześnie' : 'Zrobione'}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        )}

                        {teenTab === 'archive' && (
                          <div className="transition-opacity duration-300">
                             {historyTasks.length === 0 ? (
                               <p className="text-sm text-[#F7F4EB]/50 text-center mt-10">Brak starszych danych.</p>
                            ) : (
                              groupTasksByMonth(historyTasks).map(([monthKey, data]) => (
                                <HistoryCard key={monthKey} monthKey={monthKey} data={data} isParent={false} />
                              ))
                            )}
                          </div>
                        )}
                      </>
                    )
                  })()}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </>
  )
}

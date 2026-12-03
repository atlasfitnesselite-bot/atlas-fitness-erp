import { useEffect, useState } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dumbbell, Utensils, CalendarDays, Activity, Flame, Droplets, Plus, Trash2, Edit, Upload, FileText, Mail, Send, Download, X, Image as ImageIcon, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { useAuthStore } from "@/store/useAuthStore"
import api from '../../lib/api';
import { ChevronDown, Check } from "lucide-react"

const CustomDropdown = ({ value, onChange, options, placeholder, searchable = false, searchPlaceholder = "Search..." }) => {
  const [open, setOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")

  const filteredOptions = (searchable || options.length > 8) && searchTerm.trim()
    ? options.filter(opt => opt.label.toLowerCase().includes(searchTerm.trim().toLowerCase()))
    : options

  const closeDropdown = () => {
    setOpen(false)
    setSearchTerm("")
  }

  return (
    <div className="relative w-full">
      <button 
        type="button"
        onClick={() => {
          if (open) closeDropdown()
          else setOpen(true)
        }}
        className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      >
        <span className="truncate">
          {value ? (options.find(o => o.value === value)?.label || placeholder) : placeholder}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
      </button>
      
      {open && (
        <div className="absolute z-[100] mt-1 max-h-64 w-full overflow-auto rounded-md border bg-popover text-popover-foreground shadow-md">
          {(searchable || options.length > 8) && (
            <div className="sticky top-0 z-10 border-b bg-popover p-1.5" onClick={(e) => e.stopPropagation()}>
              <Input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-8 text-xs"
                autoFocus
              />
            </div>
          )}
          {filteredOptions.length === 0 ? (
            <div className="relative flex w-full cursor-default select-none items-center rounded-sm py-2 px-3 text-sm outline-none opacity-50">No options found</div>
          ) : (
            filteredOptions.map((opt) => (
              <div
                key={opt.value}
                onClick={() => { onChange(opt.value); closeDropdown() }}
                className={`relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none hover:bg-accent hover:text-accent-foreground ${value === opt.value ? 'bg-accent text-accent-foreground' : ''}`}
              >
                <span className="truncate">{opt.label}</span>
                {value === opt.value && (
                  <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
                    <Check className="h-4 w-4" />
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      )}
      
      {/* Invisible overlay to close dropdown when clicking outside */}
      {open && <div className="fixed inset-0 z-[90]" onClick={closeDropdown} />}
    </div>
  )
}

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024 // 5 MB

const EMPTY_PLAN_FORM = () => ({
  memberId: '',
  trainerId: '',
  type: 'WORKOUT',
  title: '',
  workoutDesc: '',
  exercises: [],
  calories: '',
  water: '',
  protein: '',
  meals: [],
  fullText: '',
  attachmentName: '',
  attachmentMimeType: '',
  attachmentDataUrl: '',
  sendEmail: false,
})

function parsePlanContent(plan) {
  if (!plan) return plan
  if (typeof plan.content === 'string') {
    try {
      return { ...plan, content: JSON.parse(plan.content) }
    } catch {
      return { ...plan, content: { fullText: plan.content } }
    }
  }
  return plan
}

function getFullName(person) {
  if (!person) return ''
  return [person.firstName, person.lastName && person.lastName !== '-' ? person.lastName : '']
    .filter(Boolean)
    .join(' ')
}

export default function MemberFitnessHub() {
  const [allPlans, setAllPlans] = useState([])
  const [selectedMemberFilter, setSelectedMemberFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [sendingEmailId, setSendingEmailId] = useState(null)
  const { toast } = useToast()

  const { hasRole, token } = useAuthStore()
  const canCreate = hasRole('OWNER') || hasRole('MANAGER') || hasRole('TRAINER')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editPlanId, setEditPlanId] = useState(null)

  const [members, setMembers] = useState([])
  const [trainers, setTrainers] = useState([])
  const [activeTab, setActiveTab] = useState('workout')

  const [formData, setFormData] = useState(EMPTY_PLAN_FORM)

  const openCreateModalForType = (planType = null) => {
    const resolvedType = planType || (activeTab === 'diet' ? 'DIET' : 'WORKOUT')
    setEditPlanId(null)
    setFormData({
      ...EMPTY_PLAN_FORM(),
      type: resolvedType,
      memberId: selectedMemberFilter && selectedMemberFilter !== 'ALL' ? selectedMemberFilter : '',
      trainerId: trainers[0]?.id?.toString() || '',
    })
    setIsDialogOpen(true)
  }

  const addExercise = () => setFormData(p => ({ ...p, exercises: [...p.exercises, { name: '', sets: 3, reps: 10 }] }))
  const removeExercise = (i) => setFormData(p => ({ ...p, exercises: p.exercises.filter((_, idx) => idx !== i) }))
  const updateExercise = (i, field, val) => setFormData(p => {
    const newEx = [...p.exercises]
    newEx[i] = { ...newEx[i], [field]: val }
    return { ...p, exercises: newEx }
  })

  const addMeal = () => setFormData(p => ({ ...p, meals: [...p.meals, { time: '', name: '', items: '' }] }))
  const removeMeal = (i) => setFormData(p => ({ ...p, meals: p.meals.filter((_, idx) => idx !== i) }))
  const updateMeal = (i, field, val) => setFormData(p => {
    const newMeals = [...p.meals]
    newMeals[i] = { ...newMeals[i], [field]: val }
    return { ...p, meals: newMeals }
  })

  const handleAttachmentChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > MAX_ATTACHMENT_BYTES) {
      toast({
        title: "File Too Large",
        description: "Please upload a picture or booklet smaller than 5 MB.",
        variant: "destructive",
      })
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setFormData(p => ({
        ...p,
        attachmentName: file.name,
        attachmentMimeType: file.type || 'application/octet-stream',
        attachmentDataUrl: typeof reader.result === 'string' ? reader.result : '',
      }))
    }
    reader.readAsDataURL(file)
  }

  const clearAttachment = () => {
    setFormData(p => ({
      ...p,
      attachmentName: '',
      attachmentMimeType: '',
      attachmentDataUrl: '',
    }))
  }

  const fetchPlans = async () => {
    try {
      setLoading(true)
      const res = await api.get("/api/pt/fitness-plans", { headers: { Authorization: `Bearer ${token}` }, noCache: true }).catch(() => ({ data: [] }))
      const data = res.data || []
      const plansArray = Array.isArray(data) ? data : (data.data || [])
      setAllPlans(plansArray.map(parsePlanContent))
    } catch (err) {
      console.error(err)
      toast({ title: "Notice", description: "Could not load current fitness plans." })
    } finally {
      setLoading(false)
    }
  }

  const visiblePlansList = selectedMemberFilter && selectedMemberFilter !== 'ALL'
    ? allPlans.filter(p => p.memberId === selectedMemberFilter)
    : allPlans

  const plans = {
    workout: visiblePlansList.find(p => p.type === 'WORKOUT') || null,
    diet: visiblePlansList.find(p => p.type === 'DIET') || null,
  }

  const fetchUsers = async () => {
    if (!canCreate) return;
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const [memRes, empRes] = await Promise.all([
        api.get("/api/members?limit=all", { headers }).catch(() => ({ data: [] })),
        api.get("/api/employees?limit=all", { headers }).catch(() => ({ data: { employees: [] } }))
      ])
      let memList = memRes.data?.data || memRes.data?.items || (Array.isArray(memRes.data) ? memRes.data : [])
      setMembers(Array.isArray(memList) ? memList : [])

      let allEmps = empRes.data?.items || empRes.data?.data || (Array.isArray(empRes.data) ? empRes.data : [])
      setTrainers(Array.isArray(allEmps) ? allEmps.filter(e => e.status === 'ACTIVE') : [])
    } catch (e) {
      console.error("Failed to fetch users", e)
    }
  }

  useEffect(() => {
    fetchPlans()
    fetchUsers()
  }, [])

  const handleCreatePlan = async (e) => {
    e.preventDefault()
    if (!formData.memberId) {
      toast({ title: "Validation", description: "Please select a member.", variant: "destructive" })
      return
    }
    const resolvedTrainerId = formData.trainerId || trainers[0]?.id?.toString() || ''
    if (!resolvedTrainerId) {
      toast({ title: "Validation", description: "Please select a trainer.", variant: "destructive" })
      return
    }
    const resolvedTitle =
      formData.title?.trim() ||
      (formData.type === 'DIET' ? 'Personalized Diet Plan' : 'Personalized Workout Plan')
    setIsSubmitting(true)
    try {
      let contentObj = {}
      if (formData.type === 'WORKOUT') {
        contentObj = {
          description: formData.workoutDesc,
          exercises: formData.exercises,
          fullText: formData.fullText,
          attachmentName: formData.attachmentName,
          attachmentMimeType: formData.attachmentMimeType,
          attachmentDataUrl: formData.attachmentDataUrl,
        }
      } else {
        contentObj = {
          calories: formData.calories,
          water: formData.water,
          protein: formData.protein,
          meals: formData.meals,
          fullText: formData.fullText,
          attachmentName: formData.attachmentName,
          attachmentMimeType: formData.attachmentMimeType,
          attachmentDataUrl: formData.attachmentDataUrl,
        }
      }

      const payload = {
        memberId: formData.memberId,
        trainerId: resolvedTrainerId,
        type: formData.type,
        title: resolvedTitle,
        content: contentObj,
        sendEmail: Boolean(formData.sendEmail),
      }

      let res
      if (editPlanId) {
        res = await api.put(`/api/pt/fitness-plans/${editPlanId}`, payload, { headers: { Authorization: `Bearer ${token}` } })
      } else {
        res = await api.post("/api/pt/fitness-plans", payload, { headers: { Authorization: `Bearer ${token}` } })
      }

      const resultData = res?.data
      if (formData.sendEmail) {
        if (resultData?.emailSent) {
          toast({ title: "Saved & Emailed", description: "Plan saved and emailed directly to the member." })
        } else {
          toast({
            title: "Plan Saved (Email Not Sent)",
            description: resultData?.emailError || "Could not send email copy.",
            variant: "destructive",
          })
        }
      } else {
        toast({ title: "Success", description: editPlanId ? "Plan updated." : "Plan created." })
      }

      setSelectedMemberFilter(formData.memberId)
      setIsDialogOpen(false)
      setEditPlanId(null)
      setFormData(EMPTY_PLAN_FORM())
      fetchPlans()
    } catch (err) {
      toast({ title: "Error", description: err.response?.data?.message || err.message || "Failed to save plan", variant: "destructive" })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSendPlanEmail = async (plan) => {
    setSendingEmailId(plan.id)
    try {
      const res = await api.post(`/api/pt/fitness-plans/${plan.id}/email`, {}, { headers: { Authorization: `Bearer ${token}` } })
      toast({
        title: "Email Sent",
        description: `Fitness plan emailed to ${res.data?.toEmail || plan.member?.email || 'member'}.`,
      })
    } catch (err) {
      toast({
        title: "Could Not Send Email",
        description: err.response?.data?.message || err.message || "Check member email and SMTP settings.",
        variant: "destructive",
      })
    } finally {
      setSendingEmailId(null)
    }
  }

  const handleDeletePlan = async (id) => {
    if (!confirm("Are you sure you want to delete this plan?")) return;
    try {
      await api.delete(`/api/pt/fitness-plans/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      toast({ title: "Success", description: "Plan deleted." });
      fetchPlans();
    } catch (e) {
      toast({ title: "Error", description: "Could not delete plan.", variant: "destructive" });
    }
  }

  const handleEditPlan = (plan) => {
    setEditPlanId(plan.id)
    const content = plan.content || {}
    setFormData({
      memberId: plan.memberId,
      trainerId: plan.trainerId,
      type: plan.type,
      title: plan.title || '',
      workoutDesc: plan.type === 'WORKOUT' ? content.description || '' : '',
      exercises: plan.type === 'WORKOUT' ? content.exercises || [] : [],
      calories: plan.type === 'DIET' ? content.calories || '' : '',
      water: plan.type === 'DIET' ? content.water || '' : '',
      protein: plan.type === 'DIET' ? content.protein || '' : '',
      meals: plan.type === 'DIET' ? content.meals || [] : [],
      fullText: content.fullText || '',
      attachmentName: content.attachmentName || '',
      attachmentMimeType: content.attachmentMimeType || '',
      attachmentDataUrl: content.attachmentDataUrl || '',
      sendEmail: false,
    })
    setIsDialogOpen(true)
  }

  const selectedMemberRecord = members.find(m => m.id?.toString() === formData.memberId)

  const renderPlanAttachmentAndText = (plan) => {
    const content = plan?.content || {}
    const hasText = Boolean(content.fullText)
    const hasFile = Boolean(content.attachmentDataUrl)
    if (!hasText && !hasFile) return null
    const isImage = (content.attachmentMimeType || '').startsWith('image/') || (content.attachmentDataUrl || '').startsWith('data:image/')

    return (
      <div className="space-y-4 mt-4 pt-4 border-t border-border">
        {hasText && (
          <div className="rounded-xl bg-muted/30 border border-border p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-primary mb-2 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Full Plan Text / Instructions
            </h4>
            <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
              {content.fullText}
            </p>
          </div>
        )}

        {hasFile && (
          <div className="rounded-xl bg-muted/20 border border-border p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                {isImage ? <ImageIcon className="w-3.5 h-3.5 text-primary" /> : <FileText className="w-3.5 h-3.5 text-primary" />}
                {isImage ? 'Uploaded Plan Picture' : 'Uploaded Plan Booklet'}
                {content.attachmentName ? ` (${content.attachmentName})` : ''}
              </span>
              <a
                href={content.attachmentDataUrl}
                download={content.attachmentName || `${plan.title || 'fitness-plan'}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                Download {isImage ? 'Picture' : 'Booklet'}
              </a>
            </div>
            {isImage ? (
              <img
                src={content.attachmentDataUrl}
                alt={content.attachmentName || plan.title}
                className="max-h-[460px] w-auto rounded-lg border border-border object-contain mx-auto bg-black/40"
              />
            ) : (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-background border border-border">
                <FileText className="w-8 h-8 text-primary shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{content.attachmentName || 'Fitness Booklet'}</p>
                  <p className="text-xs text-muted-foreground">Ready to download or send directly in member email</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card text-white p-6 sm:p-8 rounded-2xl shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-card/5 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 rounded-full bg-blue-500/10 blur-3xl"></div>
        
        <div className="relative z-10">
          <h1 className="text-3xl font-bold tracking-tight">Fitness Hub</h1>
          <p className="text-muted-foreground mt-2 max-w-lg">Track tailored workout routines and diet plans, upload pictures or booklets, and email copies directly to members.</p>
        </div>
        <div className="flex gap-3 relative z-10">
          {canCreate && (
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open)
              if (!open) {
                setEditPlanId(null)
                setFormData(EMPTY_PLAN_FORM())
              }
            }}>
              <DialogTrigger asChild>
                <Button
                  type="button"
                  onClick={() => openCreateModalForType()}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 border-0"
                >
                  <Plus className="mr-2 h-4 w-4" /> Create / Upload Plan
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editPlanId ? "Edit Fitness Plan" : "Create or Upload Fitness / Diet Plan"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreatePlan} className="space-y-4 pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>Member *</Label>
                      <CustomDropdown 
                        value={formData.memberId} 
                        onChange={v => setFormData({...formData, memberId: v})}
                        placeholder="Select Member..."
                        searchable
                        searchPlaceholder="Search member name or ID..."
                        options={members.map(m => {
                          const name = [m.firstName, m.lastName && m.lastName !== '-' ? m.lastName : ''].filter(Boolean).join(' ')
                          return {
                            value: m.id?.toString(),
                            label: m.memberId ? `${name} (${m.memberId})` : name
                          }
                        })}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Trainer (Auto-assigned if left default)</Label>
                      <CustomDropdown 
                        value={formData.trainerId || trainers[0]?.id?.toString() || ''} 
                        onChange={v => setFormData({...formData, trainerId: v})}
                        placeholder="Select Trainer..."
                        searchable
                        searchPlaceholder="Search trainer..."
                        options={trainers.map(t => {
                          const name = [t.firstName, t.lastName && t.lastName !== '-' ? t.lastName : ''].filter(Boolean).join(' ')
                          return {
                            value: t.id?.toString(),
                            label: `${name} ${t.designation?.name ? `(${t.designation.name})` : ''}`.trim()
                          }
                        })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>Plan Type</Label>
                      <CustomDropdown 
                        value={formData.type} 
                        onChange={v => setFormData({...formData, type: v})}
                        placeholder="Select Plan Type"
                        options={[
                          { value: 'WORKOUT', label: 'Workout Plan' },
                          { value: 'DIET', label: 'Diet / Nutrition Plan' }
                        ]}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Plan Title (Optional)</Label>
                      <Input value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="e.g. Fat Loss Diet / Strength Phase 1" />
                    </div>
                  </div>

                  {/* Direct Picture / Booklet Upload + Full Text + Send Email Copy right up front */}
                  <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-3.5">
                    <div className="space-y-2">
                      <Label htmlFor="plan-attachment" className="text-sm font-semibold flex items-center gap-2">
                        <Upload className="w-4 h-4 text-primary" />
                        Upload Picture or Booklet (Image / PDF / Doc, Max 5 MB)
                      </Label>
                      <label
                        htmlFor="plan-attachment"
                        className="flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border hover:border-primary/60 bg-background/70 px-4 py-3.5 cursor-pointer transition-colors text-sm text-muted-foreground hover:text-foreground"
                      >
                        <Upload className="w-4 h-4 text-primary" />
                        <span>
                          {formData.attachmentName
                            ? `Change file (${formData.attachmentName})`
                            : 'Click to upload Picture (.jpg, .png) or Booklet (.pdf, .doc)'}
                        </span>
                        <input
                          id="plan-attachment"
                          type="file"
                          accept="image/*,.pdf,.doc,.docx,.txt"
                          onChange={handleAttachmentChange}
                          className="hidden"
                        />
                      </label>

                      {formData.attachmentDataUrl && (
                        <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-background/80 px-3 py-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {formData.attachmentMimeType?.startsWith('image/') || formData.attachmentDataUrl.startsWith('data:image/') ? (
                              <img
                                src={formData.attachmentDataUrl}
                                alt="Preview"
                                className="h-12 w-12 rounded object-cover border border-border shrink-0"
                              />
                            ) : (
                              <FileText className="h-6 w-6 text-primary shrink-0" />
                            )}
                            <span className="text-xs font-medium truncate">
                              {formData.attachmentName || 'Uploaded file'}
                            </span>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={clearAttachment}
                            className="h-7 text-xs text-red-500 hover:text-red-600"
                          >
                            <X className="w-3.5 h-3.5 mr-1" /> Remove
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="plan-full-text" className="text-xs font-semibold">Full Plan Text / Diet Chart / Instructions</Label>
                      <textarea
                        id="plan-full-text"
                        rows={4}
                        value={formData.fullText}
                        onChange={e => setFormData({...formData, fullText: e.target.value})}
                        placeholder="Paste or type complete diet chart, workout routine, timing, supplements, or coach instructions..."
                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      />
                    </div>

                    {/* Direct Email Toggle */}
                    <label className="flex items-start gap-2.5 rounded-lg border border-border bg-background/70 p-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.sendEmail)}
                        onChange={e => setFormData({...formData, sendEmail: e.target.checked})}
                        className="mt-1 h-4 w-4 accent-red-600"
                      />
                      <div className="text-xs space-y-0.5">
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-primary" />
                          Send Email Copy directly to Member
                        </div>
                        <div className="text-muted-foreground">
                          {selectedMemberRecord?.email
                            ? `Will email full text + attached picture/booklet directly to ${selectedMemberRecord.email}`
                            : formData.memberId
                              ? 'Selected member has no email on profile'
                              : 'Select a member above to send directly to their email'}
                        </div>
                      </div>
                    </label>
                  </div>

                  {formData.type === 'WORKOUT' ? (
                    <div className="space-y-3 pt-2 border-t border-border">
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Structured Workout Details (Optional)</Label>
                        <Input value={formData.workoutDesc} onChange={e => setFormData({...formData, workoutDesc: e.target.value})} placeholder="e.g. Focus on progressive overload" />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <Label className="text-xs text-muted-foreground">Exercises List (Optional)</Label>
                          <Button type="button" variant="outline" size="sm" onClick={addExercise}><Plus className="h-3 w-3 mr-1" /> Add</Button>
                        </div>
                        {formData.exercises.map((ex, i) => (
                          <div key={i} className="flex gap-2 items-center bg-muted/30 border border-border p-2 rounded-md">
                            <Input placeholder="Exercise name" value={ex.name} onChange={e => updateExercise(i, 'name', e.target.value)} className="flex-1 bg-background" />
                            <Input type="number" placeholder="Sets" value={ex.sets} onChange={e => updateExercise(i, 'sets', e.target.value)} className="w-16 bg-background" />
                            <Input type="number" placeholder="Reps" value={ex.reps} onChange={e => updateExercise(i, 'reps', e.target.value)} className="w-16 bg-background" />
                            <Button type="button" variant="ghost" size="sm" onClick={() => removeExercise(i)} className="text-red-500 p-0 h-8 w-8 hover:bg-red-500/10 hover:text-red-400">&times;</Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 pt-2 border-t border-border">
                      <Label className="text-xs text-muted-foreground block">Structured Diet Targets & Meals (Optional)</Label>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="space-y-1">
                          <Label className="text-xs">Calories</Label>
                          <Input value={formData.calories} onChange={e => setFormData({...formData, calories: e.target.value})} placeholder="e.g. 2000" />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Water</Label>
                          <Input value={formData.water} onChange={e => setFormData({...formData, water: e.target.value})} placeholder="e.g. 3L" />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Protein</Label>
                          <Input value={formData.protein} onChange={e => setFormData({...formData, protein: e.target.value})} placeholder="e.g. 150g" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <Label className="text-xs text-muted-foreground">Meals Schedule (Optional)</Label>
                          <Button type="button" variant="outline" size="sm" onClick={addMeal}><Plus className="h-3 w-3 mr-1" /> Add</Button>
                        </div>
                        {formData.meals.map((meal, i) => (
                          <div key={i} className="flex flex-col gap-2 bg-muted/30 border border-border p-3 rounded-md relative mt-2">
                            <Button type="button" variant="ghost" size="sm" onClick={() => removeMeal(i)} className="absolute top-1 right-1 text-red-500 p-0 h-6 w-6 hover:bg-red-500/10 hover:text-red-400">&times;</Button>
                            <Input placeholder="Time (e.g. 8:00 AM)" value={meal.time} onChange={e => updateMeal(i, 'time', e.target.value)} className="w-full pr-8 bg-background" />
                            <Input placeholder="Meal Name (e.g. Breakfast)" value={meal.name} onChange={e => updateMeal(i, 'name', e.target.value)} className="w-full bg-background" />
                            <Input placeholder="Items (e.g. 2 eggs, toast)" value={meal.items} onChange={e => updateMeal(i, 'items', e.target.value)} className="w-full bg-background" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button type="submit" className="w-full mt-4 bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isSubmitting}>
                    {isSubmitting
                      ? (formData.sendEmail ? "Saving & Sending Email..." : "Saving...")
                      : editPlanId
                        ? (formData.sendEmail ? "Update & Email Plan" : "Update Plan")
                        : (formData.sendEmail ? "Create & Email Plan" : "Create Plan")}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
          {!canCreate && (
             <Button className="bg-card text-foreground hover:bg-slate-100 border-0">
               <Activity className="mr-2 h-4 w-4" /> Request Update
             </Button>
          )}
        </div>
      </div>

      {/* Tabs + Member Filter */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TabsList className="grid w-full max-w-md grid-cols-2 p-1 bg-secondary border border-border">
            <TabsTrigger value="workout" className="text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-sm">
              <Dumbbell className="h-4 w-4 mr-2" /> Workout Plan
            </TabsTrigger>
            <TabsTrigger value="diet" className="text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-sm">
              <Utensils className="h-4 w-4 mr-2" /> Diet Plan
            </TabsTrigger>
          </TabsList>

          {canCreate && members.length > 0 && (
            <div className="w-full sm:w-72">
              <CustomDropdown
                value={selectedMemberFilter}
                onChange={v => setSelectedMemberFilter(v)}
                placeholder="Filter by Member..."
                searchable
                searchPlaceholder="Filter member..."
                options={[
                  { value: 'ALL', label: 'All Members (Latest Plans)' },
                  ...members.map(m => {
                    const name = getFullName(m)
                    return {
                      value: m.id?.toString(),
                      label: m.memberId ? `${name} (${m.memberId})` : name,
                    }
                  }),
                ]}
              />
            </div>
          )}
        </div>
        
        {/* WORKOUT TAB */}
        <TabsContent value="workout" className="mt-6">
          {loading ? (
             <div className="space-y-4">
               <div className="h-32 bg-muted animate-pulse rounded-xl"></div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="h-48 bg-muted animate-pulse rounded-xl"></div>
                 <div className="h-48 bg-muted animate-pulse rounded-xl"></div>
               </div>
             </div>
          ) : plans.workout ? (
            <div className="space-y-6">
              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-xl">{plans.workout.title || "Current Routine"}</CardTitle>
                    <CardDescription>
                      {plans.workout.description || plans.workout.content?.description || "Follow this plan for optimal results."}
                    </CardDescription>
                    {(plans.workout.member || plans.workout.trainer) && (
                      <p className="text-xs text-muted-foreground mt-1.5">
                        {plans.workout.member ? `Member: ${getFullName(plans.workout.member)}${plans.workout.member.email ? ` (${plans.workout.member.email})` : ''}` : ''}
                        {plans.workout.member && plans.workout.trainer ? ' • ' : ''}
                        {plans.workout.trainer ? `Coach: ${getFullName(plans.workout.trainer)}` : ''}
                      </p>
                    )}
                  </div>
                  {canCreate && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={sendingEmailId === plans.workout.id}
                        onClick={() => handleSendPlanEmail(plans.workout)}
                        className="text-xs border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10"
                      >
                        {sendingEmailId === plans.workout.id ? (
                          <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5 mr-1.5" />
                        )}
                        Email Copy
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleEditPlan(plans.workout)} className="text-blue-500 hover:text-blue-400">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeletePlan(plans.workout.id)} className="text-red-500 hover:text-red-400">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  {Array.isArray(plans.workout.content?.exercises) && plans.workout.content.exercises.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {plans.workout.content.exercises.map((ex, i) => (
                        <div key={i} className="flex items-center gap-4 p-4 rounded-lg bg-background border border-border">
                          <div className="h-12 w-12 rounded-full bg-card text-white flex items-center justify-center shrink-0">
                            <Dumbbell className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="font-semibold text-foreground">{ex.name}</p>
                            <p className="text-sm text-muted-foreground">{ex.sets} Sets • {ex.reps} Reps</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {renderPlanAttachmentAndText(plans.workout)}
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card className="border-dashed border-2 border-border bg-card/50">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <div className="h-16 w-16 bg-secondary border border-border rounded-full flex items-center justify-center mb-4 text-muted-foreground">
                  <Dumbbell className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold text-foreground">No Workout Plan Yet</h3>
                <p className="text-muted-foreground max-w-md mt-2 mb-6">
                  Upload a workout picture, booklet, or full routine text and email it directly to the member.
                </p>
                {canCreate && (
                  <Button type="button" onClick={() => openCreateModalForType('WORKOUT')} className="bg-primary text-white hover:bg-primary/90">
                    <Upload className="w-4 h-4 mr-2" /> Upload Workout Picture / Booklet
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        {/* DIET TAB */}
        <TabsContent value="diet" className="mt-6">
          {loading ? (
             <div className="space-y-4">
               <div className="h-32 bg-muted animate-pulse rounded-xl"></div>
             </div>
          ) : plans.diet ? (
             <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-xl">{plans.diet.title || "Nutrition Guide"}</CardTitle>
                    <CardDescription>{plans.diet.description || plans.diet.content?.description || "Fuel your body right."}</CardDescription>
                    {(plans.diet.member || plans.diet.trainer) && (
                      <p className="text-xs text-muted-foreground mt-1.5">
                        {plans.diet.member ? `Member: ${getFullName(plans.diet.member)}${plans.diet.member.email ? ` (${plans.diet.member.email})` : ''}` : ''}
                        {plans.diet.member && plans.diet.trainer ? ' • ' : ''}
                        {plans.diet.trainer ? `Coach: ${getFullName(plans.diet.trainer)}` : ''}
                      </p>
                    )}
                  </div>
                  {canCreate && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={sendingEmailId === plans.diet.id}
                        onClick={() => handleSendPlanEmail(plans.diet)}
                        className="text-xs border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10"
                      >
                        {sendingEmailId === plans.diet.id ? (
                          <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5 mr-1.5" />
                        )}
                        Email Copy
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleEditPlan(plans.diet)} className="text-blue-500 hover:text-blue-400">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeletePlan(plans.diet.id)} className="text-red-500 hover:text-red-400">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  {(plans.diet.content?.calories || plans.diet.content?.water || plans.diet.content?.protein) && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                       <div className="bg-orange-500/10 rounded-xl p-5 border border-orange-500/20 flex items-center gap-4">
                         <div className="p-3 bg-orange-500/20 rounded-lg text-orange-400">
                           <Flame className="h-6 w-6" />
                         </div>
                         <div>
                           <p className="text-sm font-medium text-orange-400/90">Daily Calories</p>
                           <p className="text-2xl font-bold text-orange-300">{plans.diet.content?.calories || "-"} kcal</p>
                         </div>
                       </div>
                       <div className="bg-blue-500/10 rounded-xl p-5 border border-blue-500/20 flex items-center gap-4">
                         <div className="p-3 bg-blue-500/20 rounded-lg text-blue-400">
                           <Droplets className="h-6 w-6" />
                         </div>
                         <div>
                           <p className="text-sm font-medium text-blue-400/90">Water Intake</p>
                           <p className="text-2xl font-bold text-blue-300">{plans.diet.content?.water || "-"}</p>
                         </div>
                       </div>
                       <div className="bg-emerald-500/10 rounded-xl p-5 border border-emerald-500/20 flex items-center gap-4">
                         <div className="p-3 bg-emerald-500/20 rounded-lg text-emerald-400">
                           <Activity className="h-6 w-6" />
                         </div>
                         <div>
                           <p className="text-sm font-medium text-emerald-400/90">Protein Target</p>
                           <p className="text-2xl font-bold text-emerald-300">{plans.diet.content?.protein || "-"}</p>
                         </div>
                       </div>
                    </div>
                  )}

                  {Array.isArray(plans.diet.content?.meals) && plans.diet.content.meals.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="font-semibold text-lg flex items-center gap-2">
                        <CalendarDays className="h-5 w-5 text-muted-foreground" /> Meal Schedule
                      </h3>
                      <div className="space-y-3">
                        {plans.diet.content.meals.map((meal, i) => (
                          <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg bg-background border border-border">
                            <div className="flex flex-col">
                              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">{meal.time}</span>
                              <span className="font-semibold text-foreground text-lg">{meal.name}</span>
                              <span className="text-muted-foreground text-sm mt-1">{meal.items}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {renderPlanAttachmentAndText(plans.diet)}
                </CardContent>
              </Card>
          ) : (
            <Card className="border-dashed border-2 border-border bg-card/50">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <div className="h-16 w-16 bg-secondary border border-border rounded-full flex items-center justify-center mb-4 text-muted-foreground">
                  <Utensils className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold text-foreground">No Diet Plan Yet</h3>
                <p className="text-muted-foreground max-w-md mt-2 mb-6">
                  Upload a diet picture, PDF booklet, or full nutrition text and email it directly to the member.
                </p>
                {canCreate && (
                  <Button type="button" onClick={() => openCreateModalForType('DIET')} className="bg-primary text-white hover:bg-primary/90">
                    <Upload className="w-4 h-4 mr-2" /> Upload Diet Picture / Booklet
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

import { CustomSelect } from '@/components/ui/custom-select';
import { useEffect, useState, useRef } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Building, Upload, Loader2, Trash2, Plus, Lock, CreditCard, CheckCircle2, AlertTriangle } from "lucide-react"
import api from '../../lib/api';
import { useToast } from "@/hooks/use-toast"
import { useAuthStore } from "@/store/useAuthStore"

export default function Settings() {
  const { toast } = useToast()
  const { token, hasRole } = useAuthStore()
  const canManageRevenuePin = hasRole('OWNER') || hasRole('MANAGER')
  
  const [companySettings, setCompanySettings] = useState({
    companyName: "",
    contactEmail: "",
    timezone: "",
    dateFormat: ""
  })
  const [logo, setLogo] = useState(null)
  const [isSavingCompany, setIsSavingCompany] = useState(false)
  const fileInputRef = useRef(null)

  const [themeSettings, setThemeSettings] = useState({
    primaryColor: "",
    secondaryColor: "",
    mode: "light"
  })
  const [isSavingTheme, setIsSavingTheme] = useState(false)

  const [roles, setRoles] = useState([])
  const [newRoleName, setNewRoleName] = useState("")
  const [newRoleDesc, setNewRoleDesc] = useState("")
  const [isCreatingRole, setIsCreatingRole] = useState(false)

  const [revPinAccountPwd, setRevPinAccountPwd] = useState("")
  const [revNewPin, setRevNewPin] = useState("")
  const [isSavingRevPin, setIsSavingRevPin] = useState(false)

  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setIsLoading(true)
        const [companyRes, themeRes, rolesRes] = await Promise.all([
          api.get("/api/settings/company", { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: {} })),
          api.get("/api/settings/theme", { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: {} })),
          api.get("/api/roles", { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] }))
        ])
        
        if (companyRes.data) {
          setCompanySettings(prev => ({ ...prev, ...companyRes.data }))
        }
        
        const savedLogo = localStorage.getItem('companyLogo')
        if (savedLogo) setLogo(savedLogo)
        if (themeRes.data) {
          setThemeSettings(prev => ({ ...prev, ...themeRes.data }))
        }
        if (rolesRes.data) {
          setRoles(Array.isArray(rolesRes.data) ? rolesRes.data : [])
        }
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load settings."
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchSettings()
  }, [toast, token])

  const handleSaveCompany = async () => {
    try {
      setIsSavingCompany(true)
      await api.put("/api/settings/company", companySettings, { headers: { Authorization: `Bearer ${token}` } })
      toast({
        title: "Success",
        description: "Company settings updated successfully."
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update company settings."
      })
    } finally {
      setIsSavingCompany(false)
    }
  }

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        const base64String = reader.result
        setLogo(base64String)
        localStorage.setItem('companyLogo', base64String)
        toast({ title: "Success", description: "Logo uploaded locally." })
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSaveTheme = async () => {
    try {
      setIsSavingTheme(true)
      await api.put("/api/settings/theme", themeSettings, { headers: { Authorization: `Bearer ${token}` } })
      toast({
        title: "Success",
        description: "System preferences updated successfully."
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update system preferences."
      })
    } finally {
      setIsSavingTheme(false)
    }
  }

  const handleCreateRole = async (e) => {
    e.preventDefault()
    if (!newRoleName) return
    setIsCreatingRole(true)
    try {
      const { data } = await api.post("/api/roles", { name: newRoleName, description: newRoleDesc }, { headers: { Authorization: `Bearer ${token}` } })
      setRoles(prev => [...prev, data])
      setNewRoleName("")
      setNewRoleDesc("")
      toast({ title: "Success", description: "Role created successfully." })
    } catch (err) {
      toast({ variant: "destructive", title: "Error", description: err.response?.data?.message || "Failed to create role." })
    } finally {
      setIsCreatingRole(false)
    }
  }

  const handleDeleteRole = async (id) => {
    if (!confirm("Are you sure you want to delete this role?")) return;
    try {
      await api.delete(`/api/roles/${id}`, { headers: { Authorization: `Bearer ${token}` } })
      setRoles(prev => prev.filter(r => r.id !== id))
      toast({ title: "Success", description: "Role deleted successfully." })
    } catch (err) {
      toast({ variant: "destructive", title: "Error", description: "Failed to delete role." })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your company information and system preferences.</p>
      </div>

      <Tabs defaultValue="company" className="space-y-6">
        <TabsList>
          <TabsTrigger value="company">Company Profile</TabsTrigger>
          <TabsTrigger value="payment">Payment Settings</TabsTrigger>
          <TabsTrigger value="system">System Preferences</TabsTrigger>
          <TabsTrigger value="roles">Roles & Permissions</TabsTrigger>
        </TabsList>
        
        <TabsContent value="company" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Company Information</CardTitle>
              <CardDescription>Update your company details and logo.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-6">
                <div className="h-24 w-24 rounded-lg bg-slate-950 flex items-center justify-center border border-border overflow-hidden">
                  {logo ? (
                    <img src={logo} alt="Company Logo" className="h-full w-full object-contain p-1" />
                  ) : (
                    <img src="/atlas-logo.png?v=3" alt="Atlas Fitness" className="h-full w-full object-contain p-1.5" />
                  )}
                </div>
                <div className="space-y-2">
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleLogoUpload}
                  />
                  <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="mr-2 h-4 w-4" /> Upload Logo
                  </Button>
                  <p className="text-xs text-muted-foreground">Recommended size: 256x256px. Max 2MB.</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input 
                    id="companyName" 
                    value={companySettings.companyName || ""} 
                    onChange={e => setCompanySettings({...companySettings, companyName: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactEmail">Company Email</Label>
                  <Input 
                    id="contactEmail" 
                    type="email" 
                    value={companySettings.email || companySettings.contactEmail || ""} 
                    onChange={e => setCompanySettings({...companySettings, email: e.target.value, contactEmail: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="companyContact">Phone</Label>
                  <Input 
                    id="companyContact" 
                    value={companySettings.companyContact || ""} 
                    onChange={e => setCompanySettings({...companySettings, companyContact: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gstNumber">Gym GSTIN</Label>
                  <Input 
                    id="gstNumber" 
                    placeholder="e.g. 36AABCU9603R1ZM"
                    value={companySettings.gstNumber || ""} 
                    onChange={e => setCompanySettings({...companySettings, gstNumber: e.target.value})} 
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="address">Gym Address</Label>
                  <Input 
                    id="address" 
                    value={companySettings.address || ""} 
                    onChange={e => setCompanySettings({...companySettings, address: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="razorpayKeyId">
                    Razorpay Key ID (Online Payment){' '}
                    {companySettings.razorpayKeyId && companySettings.razorpayKeySecret ? (
                      <span className="text-xs text-emerald-500 font-normal ml-1">• Configured</span>
                    ) : (
                      <span className="text-xs text-amber-500 font-normal ml-1">• Not configured</span>
                    )}
                  </Label>
                  <Input 
                    id="razorpayKeyId" 
                    placeholder="rzp_live_... or rzp_test_..."
                    value={companySettings.razorpayKeyId || ""} 
                    onChange={e => setCompanySettings({...companySettings, razorpayKeyId: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="razorpayKeySecret">Razorpay Key Secret</Label>
                  <Input 
                    id="razorpayKeySecret" 
                    type="password"
                    value={companySettings.razorpayKeySecret || ""} 
                    onChange={e => setCompanySettings({...companySettings, razorpayKeySecret: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtpHost">SMTP Host</Label>
                  <Input 
                    id="smtpHost" 
                    placeholder="smtp.gmail.com"
                    value={companySettings.smtpHost || ""} 
                    onChange={e => setCompanySettings({...companySettings, smtpHost: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtpPort">SMTP Port</Label>
                  <Input 
                    id="smtpPort" 
                    type="number"
                    placeholder="587"
                    value={companySettings.smtpPort || ""} 
                    onChange={e => setCompanySettings({...companySettings, smtpPort: Number(e.target.value) || undefined})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtpUser">SMTP User</Label>
                  <Input 
                    id="smtpUser" 
                    value={companySettings.smtpUser || ""} 
                    onChange={e => setCompanySettings({...companySettings, smtpUser: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtpPass">SMTP Password / App Key</Label>
                  <Input 
                    id="smtpPass" 
                    type="password"
                    value={companySettings.smtpPass || ""} 
                    onChange={e => setCompanySettings({...companySettings, smtpPass: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Input 
                    id="timezone" 
                    value={companySettings.timezone || ""} 
                    onChange={e => setCompanySettings({...companySettings, timezone: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dateFormat">Date Format</Label>
                  <Input 
                    id="dateFormat" 
                    value={companySettings.dateFormat || ""} 
                    onChange={e => setCompanySettings({...companySettings, dateFormat: e.target.value})} 
                  />
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={handleSaveCompany} disabled={isSavingCompany}>
                {isSavingCompany ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save Changes
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="payment" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-red-500" />
                    Razorpay Online Payment Settings
                  </CardTitle>
                  <CardDescription>
                    Connect your Razorpay API keys to enable online UPI / Card / NetBanking payments on Invoices and the Office QR Portal.
                  </CardDescription>
                </div>
                {companySettings.razorpayKeyId && companySettings.razorpayKeySecret ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-500 border border-emerald-500/30">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Connected &amp; Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-500 border border-amber-500/30">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Awaiting Setup
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
                Get your API keys from <b>Razorpay Dashboard → Account &amp; Settings → API Keys</b>, paste them below, and click <b>Save Payment Settings</b>. Once saved, the yellow awaiting-setup banner on the QR Portal disappears automatically.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="paymentRazorpayKeyId">Razorpay Key ID</Label>
                  <Input
                    id="paymentRazorpayKeyId"
                    placeholder="rzp_live_... or rzp_test_..."
                    value={companySettings.razorpayKeyId || ""}
                    onChange={e => setCompanySettings({ ...companySettings, razorpayKeyId: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="paymentRazorpayKeySecret">Razorpay Key Secret</Label>
                  <Input
                    id="paymentRazorpayKeySecret"
                    type="password"
                    placeholder="Enter Razorpay Key Secret"
                    value={companySettings.razorpayKeySecret || ""}
                    onChange={e => setCompanySettings({ ...companySettings, razorpayKeySecret: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={handleSaveCompany} disabled={isSavingCompany} className="bg-red-600 hover:bg-red-700 text-white">
                {isSavingCompany ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save Payment Settings
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Brand Settings</CardTitle>
              <CardDescription>Configure the application's appearance.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="primaryColor">Primary Color</Label>
                  <div className="flex gap-2">
                    <div 
                      className="h-9 w-9 rounded border" 
                      style={{ backgroundColor: themeSettings.primaryColor || '#DC2626' }}
                    ></div>
                    <Input 
                      id="primaryColor" 
                      value={themeSettings.primaryColor || ""} 
                      onChange={e => setThemeSettings({...themeSettings, primaryColor: e.target.value})}
                      className="flex-1" 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="secondaryColor">Secondary Color</Label>
                  <div className="flex gap-2">
                    <div 
                      className="h-9 w-9 rounded border" 
                      style={{ backgroundColor: themeSettings.secondaryColor || '#0F172A' }}
                    ></div>
                    <Input 
                      id="secondaryColor" 
                      value={themeSettings.secondaryColor || ""} 
                      onChange={e => setThemeSettings({...themeSettings, secondaryColor: e.target.value})}
                      className="flex-1" 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mode">Mode</Label>
                  <CustomSelect
                    id="mode"
                    className="flex h-9 w-full rounded-md border border-border bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
                    value={themeSettings.mode || "light"}
                    onChange={e => setThemeSettings({...themeSettings, mode: e.target.value})}
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="system">System</option>
                  </CustomSelect>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={handleSaveTheme} disabled={isSavingTheme}>
                {isSavingTheme ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save Preferences
              </Button>
            </CardFooter>
          </Card>

          {canManageRevenuePin && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-amber-500" />
                  Revenue Lock PIN (4-Digit)
                </CardTitle>
                <CardDescription>
                  Set or reset the 4-digit PIN used to unlock Total Collected, Sales Reports, and Finance Reports.
                </CardDescription>
              </CardHeader>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!/^\d{4}$/.test(revNewPin)) {
                    toast({ variant: "destructive", title: "Invalid PIN", description: "Please enter exactly 4 digits." });
                    return;
                  }
                  setIsSavingRevPin(true);
                  try {
                    await api.post("/api/billing/reset-pin", {
                      accountPassword: revPinAccountPwd,
                      newPin: revNewPin,
                    });
                    toast({ title: "Revenue PIN Updated", description: "Your 4-digit Revenue PIN has been saved." });
                    setRevPinAccountPwd("");
                    setRevNewPin("");
                  } catch (err) {
                    const msg = err.response?.data?.message || "Failed to update Revenue PIN.";
                    toast({ variant: "destructive", title: "Error", description: Array.isArray(msg) ? msg.join(", ") : msg });
                  } finally {
                    setIsSavingRevPin(false);
                  }
                }}
              >
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="revPinAccountPwd">Account Login Password</Label>
                    <Input
                      id="revPinAccountPwd"
                      type="password"
                      required
                      placeholder="Enter your login password"
                      value={revPinAccountPwd}
                      onChange={(e) => setRevPinAccountPwd(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="revNewPin">New 4-Digit PIN</Label>
                    <Input
                      id="revNewPin"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      minLength={4}
                      required
                      placeholder="4 digits (e.g. 1234)"
                      value={revNewPin}
                      onChange={(e) => setRevNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    />
                  </div>
                </CardContent>
                <CardFooter>
                  <Button type="submit" disabled={isSavingRevPin}>
                    {isSavingRevPin ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Save 4-Digit PIN
                  </Button>
                </CardFooter>
              </form>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="roles" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Roles & Permissions</CardTitle>
              <CardDescription>Manage system roles and access levels.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                  <h3 className="text-sm font-medium">Existing Roles</h3>
                  {roles.length === 0 ? (
                    <div className="p-4 border rounded-lg bg-background text-muted-foreground text-sm">
                      No roles found.
                    </div>
                  ) : (
                    <div className="border rounded-lg overflow-hidden divide-y">
                      {roles.map(role => (
                        <div key={role.id} className="flex items-center justify-between p-4 bg-card hover:bg-background transition-colors">
                          <div>
                            <p className="font-semibold text-foreground">{role.name}</p>
                            <p className="text-xs text-muted-foreground">{role.description || "No description provided."}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="icon" onClick={() => handleDeleteRole(role.id)}>
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="bg-background p-4 rounded-lg border">
                  <h3 className="text-sm font-medium mb-4">Create New Role</h3>
                  <form onSubmit={handleCreateRole} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="roleName">Role Name</Label>
                      <Input 
                        id="roleName" 
                        required
                        placeholder="e.g. SENIOR_TRAINER" 
                        value={newRoleName}
                        onChange={e => setNewRoleName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="roleDesc">Description</Label>
                      <Input 
                        id="roleDesc" 
                        placeholder="Optional description" 
                        value={newRoleDesc}
                        onChange={e => setNewRoleDesc(e.target.value)}
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isCreatingRole}>
                      {isCreatingRole ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                      Add Role
                    </Button>
                  </form>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

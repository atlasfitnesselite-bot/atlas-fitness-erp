import React, { useState, useEffect } from 'react';
import api from '../../lib/api';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Search,
  Plus,
  Activity,
  AlertTriangle,
  CheckCircle,
  Wrench,
  ShieldAlert,
  Package,
  Calendar,
  MapPin,
  Tag,
  Camera,
  Upload,
  X,
  Edit,
  Image as ImageIcon,
} from 'lucide-react';

const EMPTY_FORM = () => ({
  name: '',
  equipmentId: '',
  category: 'GYM',
  brand: '',
  model: '',
  purchaseDate: '',
  purchasePrice: '',
  location: '',
  warrantyExpiry: '',
  lastServiceDate: '',
  nextServiceDate: '',
  notes: '',
  photoUrl: '',
});

/**
 * Compresses an uploaded/camera image file to a fast JPEG Data URL (max 1200px).
 */
function compressImageFile(file, maxDim = 1200, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function PhotoCaptureField({ label, value, onChange, hint, idPrefix = 'equip-photo' }) {
  const [processing, setProcessing] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      toast.error('Image must be smaller than 12 MB');
      e.target.value = '';
      return;
    }
    setProcessing(true);
    try {
      const dataUrl = await compressImageFile(file);
      onChange(dataUrl);
    } catch {
      toast.error('Failed to process image');
    } finally {
      setProcessing(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-1.5">
        <Camera className="h-3.5 w-3.5 text-primary" />
        {label}
      </Label>
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}

      {value ? (
        <div className="relative rounded-lg border border-border bg-muted/20 p-2 flex items-center gap-3">
          <img
            src={value}
            alt="Preview"
            className="h-20 w-24 rounded object-cover border border-border shrink-0"
          />
          <div className="flex-1 min-w-0 text-xs text-muted-foreground">
            Photo attached and compressed.
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange('')}
            className="text-red-400 hover:text-red-300 h-8"
          >
            <X className="h-4 w-4 mr-1" /> Remove
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <label
            htmlFor={`${idPrefix}-camera`}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-border hover:border-primary/60 bg-muted/20 px-3 py-2.5 cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <Camera className="h-3.5 w-3.5 text-primary" />
            <span>{processing ? 'Processing...' : 'Take Photo'}</span>
            <input
              id={`${idPrefix}-camera`}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFile}
              className="hidden"
            />
          </label>
          <label
            htmlFor={`${idPrefix}-gallery`}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-border hover:border-primary/60 bg-muted/20 px-3 py-2.5 cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <Upload className="h-3.5 w-3.5 text-primary" />
            <span>{processing ? 'Processing...' : 'Upload Image'}</span>
            <input
              id={`${idPrefix}-gallery`}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
          </label>
        </div>
      )}
    </div>
  );
}

const toDateInputVal = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export default function EquipmentDashboard() {
  const { token, hasRole } = useAuthStore();
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Dialogs
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingEquipmentId, setEditingEquipmentId] = useState(null);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isFaultDialogOpen, setIsFaultDialogOpen] = useState(false);
  const [isResolveDialogOpen, setIsResolveDialogOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);

  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [faults, setFaults] = useState([]);
  const [resolvingFault, setResolvingFault] = useState(null);

  // Form States
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [faultData, setFaultData] = useState({
    description: '',
    severity: 'MEDIUM',
    photoUrl: '',
  });
  const [resolveData, setResolveData] = useState({
    technicianNotes: '',
    resolvedPhotoUrl: '',
    nextServiceDate: '',
  });

  const canManage = hasRole('OWNER') || hasRole('MANAGER');

  const fetchEquipment = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (categoryFilter !== 'ALL') params.category = categoryFilter;

      const response = await api.get('/api/equipment', {
        headers: { Authorization: `Bearer ${token}` },
        params,
      });
      setEquipment(response.data || []);
    } catch (error) {
      toast.error('Failed to fetch equipment');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEquipment();
  }, [statusFilter, categoryFilter]);

  const fetchFaults = async (id) => {
    try {
      const response = await api.get(`/api/equipment/${id}/faults`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFaults(response.data || []);
    } catch (error) {
      toast.error('Failed to fetch faults');
    }
  };

  const openAddModal = () => {
    setEditingEquipmentId(null);
    setFormData(EMPTY_FORM());
    setIsAddDialogOpen(true);
  };

  const openEditModal = (item, e) => {
    if (e) e.stopPropagation();
    setEditingEquipmentId(item.id);
    setFormData({
      name: item.name || '',
      equipmentId: item.equipmentId || '',
      category: item.category || 'GYM',
      brand: item.brand || '',
      model: item.model || '',
      purchaseDate: toDateInputVal(item.purchaseDate),
      purchasePrice: item.purchasePrice ?? '',
      location: item.location || '',
      warrantyExpiry: toDateInputVal(item.warrantyExpiry),
      lastServiceDate: toDateInputVal(item.lastServiceDate),
      nextServiceDate: toDateInputVal(item.nextServiceDate),
      notes: item.notes || '',
      photoUrl: item.photoUrl || '',
    });
    setIsAddDialogOpen(true);
  };

  const handleSaveEquipment = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...formData };
      if (payload.purchasePrice !== '' && payload.purchasePrice !== null) {
        payload.purchasePrice = parseFloat(payload.purchasePrice);
      } else {
        delete payload.purchasePrice;
      }

      ['purchaseDate', 'warrantyExpiry', 'lastServiceDate', 'nextServiceDate'].forEach((key) => {
        if (!payload[key]) {
          if (editingEquipmentId) payload[key] = null;
          else delete payload[key];
        } else {
          payload[key] = new Date(payload[key]).toISOString();
        }
      });

      if (editingEquipmentId) {
        const res = await api.put(`/api/equipment/${editingEquipmentId}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Equipment updated successfully');
        if (selectedEquipment?.id === editingEquipmentId && res.data) {
          setSelectedEquipment(res.data);
        }
      } else {
        await api.post('/api/equipment', payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Equipment added successfully');
      }

      setIsAddDialogOpen(false);
      setEditingEquipmentId(null);
      setFormData(EMPTY_FORM());
      fetchEquipment();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save equipment');
    }
  };

  const handleReportFault = async (e) => {
    e.preventDefault();
    if (!selectedEquipment?.id) return;
    try {
      await api.post(`/api/equipment/${selectedEquipment.id}/faults`, faultData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Damage / Fault reported successfully');
      setIsFaultDialogOpen(false);
      fetchEquipment();
      if (isDetailDialogOpen) {
        fetchFaults(selectedEquipment.id);
      }
      setFaultData({ description: '', severity: 'MEDIUM', photoUrl: '' });
    } catch (error) {
      toast.error('Failed to report fault');
    }
  };

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      await api.put(`/api/equipment/${id}`, { status: newStatus }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success(`Equipment status updated to ${newStatus}`);
      fetchEquipment();
      if (isDetailDialogOpen && selectedEquipment?.id === id) {
        setSelectedEquipment({ ...selectedEquipment, status: newStatus });
      }
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const openResolveModal = (fault) => {
    setResolvingFault(fault);
    setResolveData({
      technicianNotes: '',
      resolvedPhotoUrl: '',
      nextServiceDate: '',
    });
    setIsResolveDialogOpen(true);
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!resolvingFault?.id) return;
    try {
      await api.put(
        `/api/equipment/faults/${resolvingFault.id}/resolve`,
        {
          technicianNotes: resolveData.technicianNotes.trim() || undefined,
          resolvedPhotoUrl: resolveData.resolvedPhotoUrl || undefined,
          nextServiceDate: resolveData.nextServiceDate
            ? new Date(resolveData.nextServiceDate).toISOString()
            : undefined,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      toast.success('Fault marked repaired & equipment activated');
      setIsResolveDialogOpen(false);
      setResolvingFault(null);
      fetchFaults(selectedEquipment.id);
      fetchEquipment();
      if (selectedEquipment) {
        setSelectedEquipment((prev) => (prev ? { ...prev, status: 'ACTIVE', lastServiceDate: new Date().toISOString() } : prev));
      }
    } catch (error) {
      toast.error('Failed to resolve fault');
    }
  };

  const openDetails = (item) => {
    setSelectedEquipment(item);
    setIsDetailDialogOpen(true);
    fetchFaults(item.id);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30">Active</Badge>;
      case 'MAINTENANCE':
        return <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30">Maintenance</Badge>;
      case 'FAULTY':
        return <Badge className="bg-red-500/15 text-red-400 border-red-500/30">Faulty</Badge>;
      case 'RETIRED':
        return <Badge className="bg-muted text-muted-foreground border-border">Retired</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case 'CRITICAL':
        return <Badge variant="destructive">Critical</Badge>;
      case 'HIGH':
        return <Badge className="bg-orange-500 hover:bg-orange-600 text-white">High</Badge>;
      case 'MEDIUM':
        return <Badge className="bg-amber-500 hover:bg-amber-600 text-white">Medium</Badge>;
      case 'LOW':
        return <Badge className="bg-blue-500 hover:bg-blue-600 text-white">Low</Badge>;
      default:
        return <Badge>{severity}</Badge>;
    }
  };

  const totalEquip = equipment.length;
  const activeEquip = equipment.filter((e) => e.status === 'ACTIVE').length;
  const maintEquip = equipment.filter((e) => e.status === 'MAINTENANCE').length;
  const faultyEquip = equipment.filter((e) => e.status === 'FAULTY').length;

  const filteredEquipment = equipment.filter(
    (item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.equipmentId && item.equipmentId.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground dark:text-white">Equipment Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Manage equipment inventory, service schedules, condition photos, and repair proof logs.
          </p>
        </div>

        <Dialog
          open={isAddDialogOpen}
          onOpenChange={(open) => {
            setIsAddDialogOpen(open);
            if (!open) {
              setEditingEquipmentId(null);
              setFormData(EMPTY_FORM());
            }
          }}
        >
          <DialogTrigger asChild>
            <Button
              onClick={openAddModal}
              className="bg-primary text-white hover:bg-primary/90"
            >
              <Plus className="mr-2 h-4 w-4" /> Add Equipment
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingEquipmentId ? 'Edit Equipment & Condition Photo' : 'Add New Equipment'}
              </DialogTitle>
              <DialogDescription>
                Register machine details, service schedule, and capture a baseline photo for damage tracking.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSaveEquipment} className="space-y-4 pt-2">
              <PhotoCaptureField
                label="Equipment Photo (Current / Baseline Condition)"
                hint="Take or upload a photo now so any future damage & repair can be compared directly."
                value={formData.photoUrl}
                onChange={(val) => setFormData({ ...formData, photoUrl: val })}
                idPrefix="equip-base"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Equipment Name *</Label>
                  <Input
                    id="name"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Treadmill Pro"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="equipmentId">Asset/Equipment ID</Label>
                  <Input
                    id="equipmentId"
                    value={formData.equipmentId}
                    onChange={(e) => setFormData({ ...formData, equipmentId: e.target.value })}
                    placeholder="e.g. TRD-001"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GYM">Gym</SelectItem>
                      <SelectItem value="CARDIO">Cardio</SelectItem>
                      <SelectItem value="STRENGTH">Strength</SelectItem>
                      <SelectItem value="CROSSFIT">Crossfit</SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="brand">Brand</Label>
                  <Input
                    id="brand"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="e.g. Life Fitness"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="model">Model</Label>
                  <Input
                    id="model"
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    placeholder="e.g. T3"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g. Floor 1 - Cardio Zone"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="purchaseDate">Purchase Date</Label>
                  <Input
                    id="purchaseDate"
                    type="date"
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="purchasePrice">Purchase Price (₹)</Label>
                  <Input
                    id="purchasePrice"
                    type="number"
                    min="0"
                    value={formData.purchasePrice}
                    onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="warrantyExpiry">Warranty Expiry</Label>
                  <Input
                    id="warrantyExpiry"
                    type="date"
                    value={formData.warrantyExpiry}
                    onChange={(e) => setFormData({ ...formData, warrantyExpiry: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lastServiceDate">Last Service Date</Label>
                  <Input
                    id="lastServiceDate"
                    type="date"
                    value={formData.lastServiceDate}
                    onChange={(e) => setFormData({ ...formData, lastServiceDate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nextServiceDate">Next Service Date</Label>
                  <Input
                    id="nextServiceDate"
                    type="date"
                    value={formData.nextServiceDate}
                    onChange={(e) => setFormData({ ...formData, nextServiceDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Input
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Any additional details..."
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-primary text-white hover:bg-primary/90">
                  {editingEquipmentId ? 'Update Equipment' : 'Save Equipment'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Equipment</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalEquip}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
            <CheckCircle className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-500">{activeEquip}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Maintenance</CardTitle>
            <Wrench className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-500">{maintEquip}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Faulty</CardTitle>
            <ShieldAlert className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{faultyEquip}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-card p-4 rounded-xl border shadow-sm">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search equipment by name or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-4 w-full md:w-auto">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-full md:w-[150px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Categories</SelectItem>
              <SelectItem value="GYM">Gym</SelectItem>
              <SelectItem value="CARDIO">Cardio</SelectItem>
              <SelectItem value="STRENGTH">Strength</SelectItem>
              <SelectItem value="CROSSFIT">Crossfit</SelectItem>
              <SelectItem value="OTHER">Other</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full md:w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
              <SelectItem value="FAULTY">Faulty</SelectItem>
              <SelectItem value="RETIRED">Retired</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Equipment Grid */}
      {loading ? (
        <div className="flex justify-center p-12">
          <Activity className="animate-spin h-8 w-8 text-primary" />
        </div>
      ) : filteredEquipment.length === 0 ? (
        <div className="text-center p-12 border rounded-xl bg-card shadow-sm">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">No equipment found</h3>
          <p className="text-muted-foreground">Try adjusting your filters or add your first equipment with a photo.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredEquipment.map((item) => {
            const faultCount = item._count?.faultReports ?? 0;
            return (
              <Card
                key={item.id}
                className="cursor-pointer hover:shadow-md transition-shadow group flex flex-col overflow-hidden"
                onClick={() => openDetails(item)}
              >
                {item.photoUrl ? (
                  <div className="relative h-44 w-full bg-black/40 overflow-hidden border-b border-border/60">
                    <img
                      src={item.photoUrl}
                      alt={item.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-2.5 right-2.5">{getStatusBadge(item.status)}</div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between px-4 py-3 bg-muted/20 border-b border-border/50">
                    <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <ImageIcon className="h-3.5 w-3.5" /> No baseline photo yet
                    </span>
                    {getStatusBadge(item.status)}
                  </div>
                )}

                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <CardTitle className="text-lg font-semibold group-hover:text-primary transition-colors">
                        {item.name}
                      </CardTitle>
                      <CardDescription className="font-mono text-xs mt-1">
                        {item.equipmentId || `EQ-${String(item.id).padStart(4, '0')}`}
                      </CardDescription>
                    </div>
                    {canManage && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        title="Edit Equipment & Photo"
                        onClick={(e) => openEditModal(item, e)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="pt-0 pb-4 space-y-2.5 flex-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground flex items-center">
                      <Tag className="h-3 w-3 mr-2" /> Brand
                    </span>
                    <span className="font-medium text-right">
                      {item.brand || '-'} {item.model ? `/ ${item.model}` : ''}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground flex items-center">
                      <MapPin className="h-3 w-3 mr-2" /> Location
                    </span>
                    <span className="font-medium">{item.location || '-'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground flex items-center">
                      <Calendar className="h-3 w-3 mr-2" /> Next Service
                    </span>
                    <span className="font-medium">
                      {item.nextServiceDate ? new Date(item.nextServiceDate).toLocaleDateString('en-IN') : '-'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm items-center">
                    <span className="text-muted-foreground flex items-center">
                      <Package className="h-3 w-3 mr-2" /> Category
                    </span>
                    <div className="flex items-center gap-1.5">
                      {faultCount > 0 && (
                        <Badge variant="outline" className="text-[11px] border-amber-500/40 text-amber-400">
                          {faultCount} {faultCount === 1 ? 'Log' : 'Logs'}
                        </Badge>
                      )}
                      <Badge variant="secondary">{item.category}</Badge>
                    </div>
                  </div>
                </CardContent>

                <div className="p-4 pt-0 mt-auto">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-red-400 border-red-500/30 hover:bg-red-500/10"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEquipment(item);
                      setFaultData({ description: '', severity: 'MEDIUM', photoUrl: '' });
                      setIsFaultDialogOpen(true);
                    }}
                  >
                    <AlertTriangle className="mr-2 h-4 w-4" /> Report Damage / Fault
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
        <DialogContent className="sm:max-w-[740px] max-h-[90vh] overflow-y-auto">
          {selectedEquipment && (
            <>
              <DialogHeader>
                <div className="flex justify-between items-start pr-8 gap-3">
                  <div>
                    <DialogTitle className="text-2xl font-bold">{selectedEquipment.name}</DialogTitle>
                    <DialogDescription className="font-mono mt-1">
                      {selectedEquipment.equipmentId || `EQ-${String(selectedEquipment.id).padStart(4, '0')}`}
                    </DialogDescription>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-2">
                      {canManage && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs"
                          onClick={(e) => openEditModal(selectedEquipment, e)}
                        >
                          <Edit className="h-3.5 w-3.5 mr-1" /> Edit / Photo
                        </Button>
                      )}
                      {getStatusBadge(selectedEquipment.status)}
                    </div>
                    {canManage && (
                      <Select
                        value={selectedEquipment.status}
                        onValueChange={(val) => handleUpdateStatus(selectedEquipment.id, val)}
                      >
                        <SelectTrigger className="h-8 text-xs w-[140px]">
                          <SelectValue placeholder="Change Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ACTIVE">Active</SelectItem>
                          <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                          <SelectItem value="FAULTY">Faulty</SelectItem>
                          <SelectItem value="RETIRED">Retired</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>
              </DialogHeader>

              <Tabs defaultValue="details" className="mt-4">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="details">Equipment Details</TabsTrigger>
                  <TabsTrigger value="faults">Damage & Repair History ({faults.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="space-y-5 pt-4">
                  {selectedEquipment.photoUrl && (
                    <div className="space-y-1.5">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Baseline Condition Photo</p>
                      <img
                        src={selectedEquipment.photoUrl}
                        alt={selectedEquipment.name}
                        onClick={() => setLightboxImage(selectedEquipment.photoUrl)}
                        className="max-h-64 w-full rounded-lg border border-border object-cover cursor-zoom-in"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-6 bg-muted/30 p-4 rounded-lg border">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Category</p>
                      <p className="font-medium">{selectedEquipment.category}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Location</p>
                      <p className="font-medium">{selectedEquipment.location || '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Brand & Model</p>
                      <p className="font-medium">
                        {selectedEquipment.brand || '-'} / {selectedEquipment.model || '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Warranty Expiry</p>
                      <p className="font-medium">
                        {selectedEquipment.warrantyExpiry
                          ? new Date(selectedEquipment.warrantyExpiry).toLocaleDateString('en-IN')
                          : '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Purchase Date</p>
                      <p className="font-medium">
                        {selectedEquipment.purchaseDate
                          ? new Date(selectedEquipment.purchaseDate).toLocaleDateString('en-IN')
                          : '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Purchase Price</p>
                      <p className="font-medium">
                        {selectedEquipment.purchasePrice
                          ? `₹${Number(selectedEquipment.purchasePrice).toLocaleString('en-IN')}`
                          : '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Last Service</p>
                      <p className="font-medium">
                        {selectedEquipment.lastServiceDate
                          ? new Date(selectedEquipment.lastServiceDate).toLocaleDateString('en-IN')
                          : '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Next Service</p>
                      <p className="font-medium">
                        {selectedEquipment.nextServiceDate
                          ? new Date(selectedEquipment.nextServiceDate).toLocaleDateString('en-IN')
                          : '-'}
                      </p>
                    </div>
                  </div>

                  {selectedEquipment.notes && (
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Notes</p>
                      <div className="text-sm bg-muted/30 p-4 rounded-lg border whitespace-pre-wrap">
                        {selectedEquipment.notes}
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="faults" className="space-y-4 pt-4">
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-400 border-red-500/30 hover:bg-red-500/10"
                      onClick={() => {
                        setFaultData({ description: '', severity: 'MEDIUM', photoUrl: '' });
                        setIsFaultDialogOpen(true);
                      }}
                    >
                      <Camera className="h-3.5 w-3.5 mr-1.5" /> Report New Damage / Fault
                    </Button>
                  </div>

                  {faults.length === 0 ? (
                    <div className="text-center p-8 border border-dashed rounded-lg bg-muted/10">
                      <CheckCircle className="h-10 w-10 text-emerald-500 mx-auto mb-3 opacity-50" />
                      <p className="text-muted-foreground">No damage or fault reports recorded for this equipment.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[420px] overflow-y-auto pr-2">
                      {faults.map((fault) => (
                        <div
                          key={fault.id}
                          className="border rounded-lg p-4 bg-card shadow-sm flex flex-col gap-3"
                        >
                          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                            <div className="space-y-1.5 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                {getSeverityBadge(fault.severity)}
                                <Badge variant="outline" className="text-[11px]">
                                  {fault.status}
                                </Badge>
                                <span className="text-xs text-muted-foreground font-mono">
                                  {new Date(fault.createdAt).toLocaleString('en-IN')}
                                </span>
                              </div>
                              <p className="text-sm font-medium text-foreground">{fault.description}</p>
                              <p className="text-xs text-muted-foreground">
                                Reported by: {typeof fault.reportedBy === 'object' ? fault.reportedBy?.name : fault.reportedBy || 'Staff'}
                              </p>
                            </div>

                            {canManage && fault.status !== 'RESOLVED' && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="w-full sm:w-auto shrink-0 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                                onClick={() => openResolveModal(fault)}
                              >
                                <Wrench className="h-3.5 w-3.5 mr-1.5" /> Mark Repaired
                              </Button>
                            )}
                          </div>

                          {(fault.photoUrl || fault.resolvedPhotoUrl) && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/60">
                              {fault.photoUrl && (
                                <div className="space-y-1">
                                  <span className="text-[11px] font-semibold text-red-400 uppercase">
                                    Damage Photo
                                  </span>
                                  <img
                                    src={fault.photoUrl}
                                    alt="Reported damage"
                                    onClick={() => setLightboxImage(fault.photoUrl)}
                                    className="h-36 w-full rounded-md border border-border object-cover cursor-zoom-in"
                                  />
                                </div>
                              )}
                              {fault.resolvedPhotoUrl && (
                                <div className="space-y-1">
                                  <span className="text-[11px] font-semibold text-emerald-400 uppercase">
                                    After Repair Photo
                                  </span>
                                  <img
                                    src={fault.resolvedPhotoUrl}
                                    alt="After repair"
                                    onClick={() => setLightboxImage(fault.resolvedPhotoUrl)}
                                    className="h-36 w-full rounded-md border border-border object-cover cursor-zoom-in"
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {fault.status === 'RESOLVED' && (
                            <div className="rounded-md bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 text-xs text-emerald-400 space-y-1">
                              <div className="flex items-center font-semibold">
                                <CheckCircle className="h-3.5 w-3.5 mr-1.5" />
                                Repaired on {fault.resolvedAt ? new Date(fault.resolvedAt).toLocaleDateString('en-IN') : '-'}
                              </div>
                              {fault.technicianNotes && (
                                <p className="text-emerald-300/90">Notes: {fault.technicianNotes}</p>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Report Damage / Fault Dialog */}
      <Dialog open={isFaultDialogOpen} onOpenChange={setIsFaultDialogOpen}>
        <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Report Equipment Damage / Fault</DialogTitle>
            <DialogDescription>
              Snap a photo of what happened for {selectedEquipment?.name} (
              {selectedEquipment?.equipmentId || (selectedEquipment ? `EQ-${String(selectedEquipment.id).padStart(4, '0')}` : '')})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReportFault} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="severity">Severity Level</Label>
              <Select value={faultData.severity} onValueChange={(v) => setFaultData({ ...faultData, severity: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOW">Low - Usable but needs attention</SelectItem>
                  <SelectItem value="MEDIUM">Medium - Affects usage</SelectItem>
                  <SelectItem value="HIGH">High - Unusable</SelectItem>
                  <SelectItem value="CRITICAL">Critical - Safety risk</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">What Happened (Damage / Issue Description) *</Label>
              <textarea
                id="description"
                required
                className="flex min-h-[90px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={faultData.description}
                onChange={(e) => setFaultData({ ...faultData, description: e.target.value })}
                placeholder="Describe what broke or got damaged..."
              />
            </div>

            <PhotoCaptureField
              label="Damage Photo (Recommended)"
              hint="Capture clear evidence of the damaged part right when it occurs."
              value={faultData.photoUrl}
              onChange={(val) => setFaultData({ ...faultData, photoUrl: val })}
              idPrefix="fault-damage"
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsFaultDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive">
                Submit Damage Report
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Complete Repair / Resolve Dialog */}
      <Dialog open={isResolveDialogOpen} onOpenChange={setIsResolveDialogOpen}>
        <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Log Immediate Repair & Activate</DialogTitle>
            <DialogDescription>
              Record what was fixed, attach an after-repair photo if needed, and update the next service date.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResolveSubmit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Repair / Technician Notes</Label>
              <textarea
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={resolveData.technicianNotes}
                onChange={(e) => setResolveData({ ...resolveData, technicianNotes: e.target.value })}
                placeholder="e.g. Replaced cable & tested full load safely..."
              />
            </div>

            <PhotoCaptureField
              label="After-Repair Proof Photo (Optional)"
              value={resolveData.resolvedPhotoUrl}
              onChange={(val) => setResolveData({ ...resolveData, resolvedPhotoUrl: val })}
              idPrefix="repair-proof"
            />

            <div className="space-y-2">
              <Label>Update Next Service Date (Optional)</Label>
              <Input
                type="date"
                value={resolveData.nextServiceDate}
                onChange={(e) => setResolveData({ ...resolveData, nextServiceDate: e.target.value })}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsResolveDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white">
                Complete Repair & Mark Active
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Fullscreen Photo Preview */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <Button
              size="icon"
              variant="secondary"
              className="absolute -top-3 -right-3 rounded-full h-8 w-8"
              onClick={() => setLightboxImage(null)}
            >
              <X className="h-4 w-4" />
            </Button>
            <img
              src={lightboxImage}
              alt="Full view"
              className="max-h-[85vh] max-w-full rounded-lg border border-border object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

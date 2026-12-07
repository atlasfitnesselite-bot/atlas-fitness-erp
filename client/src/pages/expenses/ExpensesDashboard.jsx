import { CustomSelect } from '@/components/ui/custom-select';
import React, { useState, useEffect, useMemo } from "react";
import api from '../../lib/api';
import ProtectedAmount, { PinAmountsToggle } from '@/components/ProtectedAmount';
import {
  Plus,
  IndianRupee,
  Calendar,
  FileText,
  LayoutList,
  Loader2,
  Pencil,
  Trash2,
  FolderPlus,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

const getTodayDateStr = () => new Date().toISOString().split("T")[0];

export default function ExpensesDashboard() {
  const { toast } = useToast();
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);

  // Form state
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(getTodayDateStr());
  const [category, setCategory] = useState("");

  // Inline custom category creation
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [expensesRes, categoriesRes] = await Promise.all([
        api.get("/api/expenses"),
        api.get("/api/expenses/categories"),
      ]);

      setExpenses(Array.isArray(expensesRes.data) ? expensesRes.data : []);
      setCategories(Array.isArray(categoriesRes.data) ? categoriesRes.data : []);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error fetching data",
        description: error.response?.data?.message || error.message || "Failed to load expenses data",
      });
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingExpense(null);
    setAmount("");
    setDescription("");
    setDate(getTodayDateStr());
    setCategory(categories[0]?.id || "");
    setShowNewCat(false);
    setNewCategoryName("");
    setIsModalOpen(true);
  };

  const openEditModal = (expense) => {
    setEditingExpense(expense);
    setAmount(String(expense.amount ?? ""));
    setDescription(expense.description || "");
    const rawDate = expense.date ? new Date(expense.date) : null;
    setDate(
      rawDate && !Number.isNaN(rawDate.getTime())
        ? rawDate.toISOString().split("T")[0]
        : getTodayDateStr(),
    );
    setCategory(expense.categoryId || expense.category?.id || categories[0]?.id || "");
    setShowNewCat(false);
    setNewCategoryName("");
    setIsModalOpen(true);
  };

  const handleAddCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      toast({
        variant: "destructive",
        title: "Category name required",
        description: "Please enter a name for the new expense category.",
      });
      return;
    }
    setCreatingCategory(true);
    try {
      const res = await api.post("/api/expenses/categories", { name: trimmed });
      const created = res.data;
      await fetchData();
      if (created?.id) {
        setCategory(created.id);
      }
      setNewCategoryName("");
      setShowNewCat(false);
      toast({
        title: "Category Added",
        description: `"${created?.name || trimmed}" is now available.`,
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to create category",
        description: error.response?.data?.message || error.message || "Could not add category",
      });
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0 || !description.trim() || !date || !category) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please select a category and enter a valid amount, description, and date.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        amount: Number(amount),
        description: description.trim(),
        date,
        categoryId: category,
      };

      if (editingExpense?.id) {
        await api.patch(`/api/expenses/${editingExpense.id}`, payload);
        toast({
          title: "Expense Updated",
          description: "The expense record has been updated successfully.",
        });
      } else {
        await api.post("/api/expenses", payload);
        toast({
          title: "Expense Recorded",
          description: "Your expense has been added successfully.",
        });
      }

      setAmount("");
      setDescription("");
      setDate(getTodayDateStr());
      setCategory("");
      setEditingExpense(null);
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      toast({
        variant: "destructive",
        title: editingExpense ? "Failed to update expense" : "Failed to record expense",
        description: error.response?.data?.message || error.message || "An error occurred",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = async (expense) => {
    if (!window.confirm(`Delete expense "${expense.description}" (₹${Number(expense.amount || 0).toFixed(2)})?`)) {
      return;
    }
    try {
      await api.delete(`/api/expenses/${expense.id}`);
      toast({
        title: "Expense Deleted",
        description: "The expense record was removed.",
      });
      fetchData();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to delete expense",
        description: error.response?.data?.message || error.message || "An error occurred",
      });
    }
  };

  const stats = useMemo(() => {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();
    let total = 0;
    let thisMonth = 0;
    expenses.forEach((exp) => {
      const amt = Number(exp.amount || 0);
      total += amt;
      const d = exp.date ? new Date(exp.date) : null;
      if (d && !Number.isNaN(d.getTime()) && d.getFullYear() === curYear && d.getMonth() === curMonth) {
        thisMonth += amt;
      }
    });
    return { total, thisMonth, count: expenses.length };
  }, [expenses]);

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return new Intl.DateTimeFormat('en-IN', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    }).format(d);
  };

  const formatCurrency = (val) => {
    const num = Number(val);
    if (isNaN(num)) return "₹0.00";
    return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Expenses</h2>
          <p className="text-muted-foreground">
            Manage, record, and update your company expenses.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <PinAmountsToggle />
          <Button onClick={openCreateModal}>
            <Plus className="mr-2 h-4 w-4" />
            Record Expense
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              <ProtectedAmount value={stats.total} decimals={2} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">This Month</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-400">
              <ProtectedAmount value={stats.thisMonth} decimals={2} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Recorded Entries</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.count}</div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <form onSubmit={handleSaveExpense}>
            <DialogHeader>
              <DialogTitle>{editingExpense ? "Update Expense" : "Record New Expense"}</DialogTitle>
              <DialogDescription>
                {editingExpense
                  ? "Modify the details of this expense record."
                  : "Add a new expense record to the system."}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="category" className="text-right pt-2.5">
                  Category
                </Label>
                <div className="col-span-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <LayoutList className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none z-10" />
                      <CustomSelect
                        id="category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        required
                      >
                        <option value="" disabled>Select category</option>
                        {categories.map((c, i) => {
                          const catId = typeof c === 'object' ? (c.id || c._id) : c;
                          const catName = typeof c === 'object' ? (c.name || c.id || `Category ${i}`) : c;
                          return (
                            <option key={catId || i} value={catId}>
                              {catName}
                            </option>
                          );
                        })}
                      </CustomSelect>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-10 w-10 shrink-0"
                      title="Add new category"
                      onClick={() => setShowNewCat((prev) => !prev)}
                    >
                      <FolderPlus className="h-4 w-4" />
                    </Button>
                  </div>
                  {showNewCat && (
                    <div className="flex items-center gap-2 pt-1">
                      <Input
                        placeholder="New category name..."
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        className="h-8 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 text-xs"
                        disabled={creatingCategory}
                        onClick={handleAddCategory}
                      >
                        {creatingCategory ? <Loader2 className="h-3 w-3 animate-spin" /> : "Add"}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="amount" className="text-right">
                  Amount
                </Label>
                <div className="col-span-3 relative">
                  <IndianRupee className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="0.00"
                    className="pl-9"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="description" className="text-right">
                  Description
                </Label>
                <div className="col-span-3 relative">
                  <FileText className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="description"
                    placeholder="e.g. TV, Equipment repair, Electricity"
                    className="pl-9"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="date" className="text-right">
                  Date
                </Label>
                <div className="col-span-3 relative">
                  <Calendar className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="date"
                    type="date"
                    className="pl-9"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingExpense ? (
                  "Update Expense"
                ) : (
                  "Save Expense"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle>Recent Expenses</CardTitle>
          <CardDescription>
            A list of all recorded company expenses. Click Edit to update any entry.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                        No expenses found. Click &ldquo;Record Expense&rdquo; to add one.
                      </TableCell>
                    </TableRow>
                  ) : (
                    expenses.map((expense, idx) => (
                      <TableRow key={expense.id || idx}>
                        <TableCell className="whitespace-nowrap">{formatDate(expense.date)}</TableCell>
                        <TableCell className="font-medium">{expense.description}</TableCell>
                        <TableCell>
                          <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold">
                            {expense.category?.name || expense.category || "General"}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-semibold whitespace-nowrap">
                          <ProtectedAmount value={expense.amount} decimals={2} />
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => openEditModal(expense)}
                            >
                              <Pencil className="h-3.5 w-3.5 mr-1" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs text-red-500 border-red-500/30 hover:bg-red-500/10"
                              onClick={() => handleDeleteExpense(expense)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

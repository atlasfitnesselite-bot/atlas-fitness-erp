import { useAuthStore } from '@/store/useAuthStore';
import api from '../../../lib/api';
import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, ShieldAlert, FileText, ArrowRightLeft, Upload, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import RenewPlanDialog from '@/components/RenewPlanDialog';
import { evaluateSubscriptionRenewal, RENEWAL_WINDOW_DAYS } from '@/lib/renewalUtils';

const MembershipTab = ({ member, refreshMember }) => {
  const [isFreezing, setIsFreezing] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const [isRenewOpen, setIsRenewOpen] = useState(false);
  const [renewInitialPlanId, setRenewInitialPlanId] = useState('');

  const sortedSubscriptions = useMemo(
    () =>
      [...(member.subscriptions || [])].sort(
        (a, b) => new Date(b.endDate) - new Date(a.endDate),
      ),
    [member.subscriptions],
  );

  const activeSubscription = sortedSubscriptions.find(
    (s) => s.status === 'ACTIVE' || s.status === 'FROZEN',
  );
  const displaySubscription = activeSubscription || sortedSubscriptions[0] || null;

  const renewalEval = useMemo(
    () => evaluateSubscriptionRenewal(displaySubscription),
    [displaySubscription],
  );
  const isRenewalWindowOpen =
    !displaySubscription ||
    renewalEval.isEligible ||
    renewalEval.state === 'CANCELLED';

  const isDisplayExpired = useMemo(() => {
    if (!displaySubscription) return false;
    return renewalEval.state === 'EXPIRED';
  }, [displaySubscription, renewalEval]);

  const openRenewModal = (planId = '') => {
    setRenewInitialPlanId(planId || displaySubscription?.planId || displaySubscription?.plan?.id || '');
    setIsRenewOpen(true);
  };

  const handleFreeze = async () => {
    if (!activeSubscription) return;
    try {
      setIsFreezing(true);
      const frozenUntil = new Date();
      frozenUntil.setDate(frozenUntil.getDate() + 30); // Default freeze for 30 days
      
      const token = localStorage.getItem("token") || '';
      const response = await api.put(`/api/members/${member.id}/subscriptions/${activeSubscription.id}/freeze`, 
        { frozenUntil: frozenUntil.toISOString() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.data) throw new Error("Failed");
      toast.success("Membership frozen successfully for 30 days");
      refreshMember();
    } catch (error) {
      toast.error("Failed to freeze membership");
    } finally {
      setIsFreezing(false);
    }
  };

  const handleTransfer = async () => {
    // In a real app, this would open a dialog to select a target member
    toast.info("Transfer dialog would open here");
  };

  const handleUploadAgreement = async () => {
    if (!activeSubscription) return;
    try {
      const token = localStorage.getItem("token") || '';
      const response = await api.put(`/api/members/${member.id}/subscriptions/${activeSubscription.id}/agreement`, 
        { agreementUrl: "https://example.com/agreement.pdf" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.data) throw new Error("Failed");
      toast.success("Agreement uploaded successfully");
      refreshMember();
    } catch (error) {
      toast.error("Failed to upload agreement");
    }
  };

  if (!member.subscriptions || member.subscriptions.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-12 text-center">
          <ShieldAlert className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold">No Membership Record</h3>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">
            This member does not have any active or past memberships on record.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current / Latest Membership Plan */}
      <Card className="border-primary/20 bg-gradient-to-br from-card to-primary/5">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <CardTitle className="text-2xl flex items-center gap-2 flex-wrap">
                {displaySubscription?.plan?.name || "No Membership Plan Assigned"}
                {displaySubscription?.status === 'ACTIVE' && !isDisplayExpired && (
                  <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20">Active</Badge>
                )}
                {displaySubscription?.status === 'FROZEN' && (
                  <Badge className="bg-amber-500/10 text-amber-500 hover:bg-amber-500/20">Frozen</Badge>
                )}
                {isDisplayExpired && (
                  <Badge className="bg-red-500/15 text-red-500 border border-red-500/30">Expired</Badge>
                )}
                {displaySubscription?.status === 'CANCELLED' && (
                  <Badge variant="outline" className="text-muted-foreground">Cancelled</Badge>
                )}
              </CardTitle>
              <CardDescription className="mt-2">
                {renewalEval.state === 'EXPIRING_SOON'
                  ? renewalEval.daysLeft === 0
                    ? 'Plan ends today — renewal window is open'
                    : `Plan ends in ${renewalEval.daysLeft} day(s) — renewal window is open`
                  : activeSubscription && !isDisplayExpired
                    ? `Active plan — renewal unlocks ${RENEWAL_WINDOW_DAYS} days before expiry`
                    : displaySubscription
                      ? 'Latest Membership Plan has ended — renew same plan or switch to a new package'
                      : 'Assign a membership package and generate an invoice'}
              </CardDescription>
            </div>
            <div className="flex flex-col sm:items-end gap-2">
              <div className="text-left sm:text-right">
                <div className="text-2xl font-bold text-primary">
                  ₹{displaySubscription?.plan?.price?.toLocaleString('en-IN') || 0}
                </div>
                <div className="text-sm text-muted-foreground">
                  {displaySubscription?.plan?.durationInMonths
                    ? `${displaySubscription.plan.durationInMonths} Months`
                    : 'Not Assigned'}
                </div>
              </div>
              {isRenewalWindowOpen ? (
                <Button
                  onClick={() => openRenewModal()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  {displaySubscription ? 'Renew Plan' : 'Assign & Activate Plan'}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => openRenewModal()}
                  className="border-border text-muted-foreground hover:text-foreground"
                >
                  <ArrowRightLeft className="h-4 w-4 mr-2" />
                  Upgrade / Switch Plan
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-background rounded-md">
                  <Calendar className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Start Date</p>
                  <p className="font-medium">
                    {displaySubscription?.startDate ? format(new Date(displaySubscription.startDate), "MMM dd, yyyy") : 'N/A'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-background rounded-md">
                  <Calendar className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    {isDisplayExpired ? 'Expired On' : 'Renewal Date'}
                  </p>
                  <p className={`font-medium ${isDisplayExpired ? 'text-red-400' : ''}`}>
                    {displaySubscription?.endDate ? format(new Date(displaySubscription.endDate), "MMM dd, yyyy") : 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {activeSubscription?.isFrozen && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                  <p className="text-sm font-medium text-amber-600">Membership Frozen</p>
                  <p className="text-xs text-amber-600/80 mt-1">
                    Until {activeSubscription.frozenUntil ? format(new Date(activeSubscription.frozenUntil), "MMM dd, yyyy") : 'Unknown'}
                  </p>
                </div>
              )}
              
              <div className="flex items-center gap-3">
                <div className="p-2 bg-background rounded-md">
                  <FileText className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">Digital Agreement</p>
                  <div className="flex items-center justify-between">
                    <p className="font-medium">
                      {displaySubscription?.agreementUrl ? (
                        <span className="text-emerald-500 flex items-center gap-1"><Badge variant="outline" className="text-emerald-500 border-emerald-500/30">Signed</Badge></span>
                      ) : (
                        <span className="text-destructive flex items-center gap-1"><Badge variant="outline" className="text-destructive border-destructive/30">Missing</Badge></span>
                      )}
                    </p>
                    {activeSubscription && !activeSubscription?.agreementUrl && (
                      <Button variant="ghost" size="sm" onClick={handleUploadAgreement} className="h-8">
                        <Upload className="h-3 w-3 mr-2" /> Upload
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mt-8 pt-6 border-t border-border/50">
            <Button 
              variant="outline" 
              className="bg-background"
              onClick={handleFreeze}
              disabled={isFreezing || activeSubscription?.isFrozen || !activeSubscription}
            >
              <ShieldAlert className="h-4 w-4 mr-2 text-amber-500" />
              {activeSubscription?.isFrozen ? 'Currently Frozen' : 'Freeze Membership'}
            </Button>
            <Button 
              variant="outline" 
              className="bg-background"
              onClick={handleTransfer}
              disabled={isTransferring || !activeSubscription}
            >
              <ArrowRightLeft className="h-4 w-4 mr-2 text-blue-500" />
              Transfer Ownership
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Past Subscriptions (If any) */}
      {sortedSubscriptions.filter((s) => s.id !== activeSubscription?.id).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Membership History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {sortedSubscriptions
                .filter((s) => s.id !== activeSubscription?.id)
                .map((sub) => (
                <div key={sub.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border rounded-lg bg-muted/20">
                  <div>
                    <p className="font-medium">{sub.plan?.name || 'Custom Plan'}</p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(sub.startDate), "MMM dd, yyyy")} - {format(new Date(sub.endDate), "MMM dd, yyyy")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{sub.status}</Badge>
                    {isRenewalWindowOpen && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openRenewModal(sub.planId || sub.plan?.id)}
                        className="h-8 text-xs border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                      >
                        <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                        Renew This Plan
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <RenewPlanDialog
        open={isRenewOpen}
        onOpenChange={setIsRenewOpen}
        member={member}
        currentSubscription={displaySubscription}
        initialPlanId={renewInitialPlanId}
        onSuccess={refreshMember}
      />
    </div>
  );
};

export default MembershipTab;

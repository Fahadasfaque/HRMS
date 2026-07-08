import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '../../components/ui/alert';
import { BookOpen, ShieldAlert, CheckCircle, Award, Loader2 } from 'lucide-react';

export const Policies = () => {
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchPolicies = async () => {
    try {
      const res = await api.get('/api/policies');
      setPolicies(res.data);
    } catch (err) {
      console.error('Error fetching policies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  const handleAcknowledge = async (policyId) => {
    setActionLoading(true);
    try {
      await api.post(`/api/policies/${policyId}/acknowledge`);
      alert('Policy acknowledged successfully.');
      await fetchPolicies();
    } catch (err) {
      console.error('Acknowledgment error:', err);
      alert(err.response?.data?.message || 'Error acknowledging policy.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Policies & Compliance</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Read company-wide standard operating procedures and confirm policy compliance.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : policies.length === 0 ? (
        <Card className="p-8 text-center border-dashed">
          <BookOpen className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm font-semibold text-muted-foreground">No policies published yet.</p>
        </Card>
      ) : (
        <div className="space-y-6">
          {policies.map((policy) => {
            const needsAck = policy.requiresAcknowledgment && !policy.acknowledged;

            return (
              <Card
                key={policy._id}
                className={`border shadow-sm transition-all duration-300 ${
                  needsAck
                    ? 'border-amber-500/30 bg-amber-500/5 shadow-amber-500/5'
                    : 'border-border bg-card'
                }`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <CardTitle className="text-lg font-display flex items-center gap-2">
                        <BookOpen className="h-5 w-5 text-primary shrink-0" />
                        <span>{policy.title}</span>
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Published by {policy.publishedBy?.email || 'HR Admin'} on{' '}
                        {new Date(policy.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </CardDescription>
                    </div>

                    <div className="flex gap-2">
                      {policy.requiresAcknowledgment ? (
                        policy.acknowledged ? (
                          <Badge variant="success" className="gap-1">
                            <CheckCircle className="h-3 w-3" /> Acknowledged
                          </Badge>
                        ) : (
                          <Badge variant="warning" className="gap-1 animate-pulse">
                            <ShieldAlert className="h-3 w-3" /> Acknowledgment Required
                          </Badge>
                        )
                      ) : (
                        <Badge variant="secondary">Info Only</Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="prose dark:prose-invert max-w-none text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">
                  {policy.content}
                </CardContent>

                {needsAck && (
                  <CardFooter className="bg-amber-500/5 border-t border-amber-500/10 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-start gap-2 text-amber-800 dark:text-amber-400 text-xs">
                      <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                      <p>
                        <strong>Compliance Notice</strong>: As an active employee, you are required to confirm that you have read and understood the rules described in this document.
                      </p>
                    </div>
                    <Button
                      onClick={() => handleAcknowledge(policy._id)}
                      disabled={actionLoading}
                      size="sm"
                      className="bg-amber-600 hover:bg-amber-700 text-white font-display shrink-0"
                    >
                      {actionLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                      ) : (
                        <Award className="h-4 w-4 mr-1.5" />
                      )}
                      I Acknowledge
                    </Button>
                  </CardFooter>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Policies;

import { useState, useEffect } from "react";
import "@/App.css";
import axios from "axios";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Server, HardDrive, Cpu, MemoryStick, Globe, RefreshCw, CheckCircle, XCircle, Clock, AlertCircle } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [environments, setEnvironments] = useState([]);
  const [selectedEnvironment, setSelectedEnvironment] = useState("");
  const [vms, setVms] = useState([]);
  const [selectedVMs, setSelectedVMs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [migrationTasks, setMigrationTasks] = useState([]);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [pollingInterval, setPollingInterval] = useState(null);

  // Fetch environments on mount
  useEffect(() => {
    fetchEnvironments();
    fetchMigrationTasks();
  }, []);

  // Fetch VMs when environment changes
  useEffect(() => {
    if (selectedEnvironment) {
      fetchVMs(selectedEnvironment);
      setSelectedVMs([]);
    }
  }, [selectedEnvironment]);

  // Poll for task updates when dialog is open
  useEffect(() => {
    if (showTaskDialog && selectedTask) {
      const interval = setInterval(() => {
        fetchTaskStatus(selectedTask.id);
      }, 3000);
      setPollingInterval(interval);
      return () => clearInterval(interval);
    } else {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    }
  }, [showTaskDialog, selectedTask]);

  const fetchEnvironments = async () => {
    try {
      const response = await axios.get(`${API}/environments`);
      setEnvironments(response.data);
      if (response.data.length > 0) {
        setSelectedEnvironment(response.data[0].id);
      }
    } catch (error) {
      console.error("Error fetching environments:", error);
      toast.error("Failed to fetch vCenter environments");
    }
  };

  const fetchVMs = async (environmentId) => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/vms?environment_id=${environmentId}`);
      setVms(response.data);
    } catch (error) {
      console.error("Error fetching VMs:", error);
      toast.error("Failed to fetch VMs");
    } finally {
      setLoading(false);
    }
  };

  const fetchMigrationTasks = async () => {
    try {
      const response = await axios.get(`${API}/migration-tasks`);
      setMigrationTasks(response.data);
    } catch (error) {
      console.error("Error fetching migration tasks:", error);
    }
  };

  const fetchTaskStatus = async (taskId) => {
    try {
      const response = await axios.get(`${API}/migration-status/${taskId}`);
      setSelectedTask(response.data);
      fetchMigrationTasks();
    } catch (error) {
      console.error("Error fetching task status:", error);
    }
  };

  const handleVMSelect = (vmId) => {
    setSelectedVMs(prev => 
      prev.includes(vmId) 
        ? prev.filter(id => id !== vmId)
        : [...prev, vmId]
    );
  };

  const handleSelectAll = () => {
    if (selectedVMs.length === vms.length) {
      setSelectedVMs([]);
    } else {
      setSelectedVMs(vms.map(vm => vm.id));
    }
  };

  const startMigration = async () => {
    if (selectedVMs.length === 0) {
      toast.error("Please select at least one VM to migrate");
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post(`${API}/migrate`, {
        vm_ids: selectedVMs,
        environment_id: selectedEnvironment
      });
      
      toast.success(`Migration started for ${response.data.vm_names.length} VM(s)`);
      
      // Open task dialog
      const taskId = response.data.task_id;
      const taskResponse = await axios.get(`${API}/migration-status/${taskId}`);
      setSelectedTask(taskResponse.data);
      setShowTaskDialog(true);
      
      setSelectedVMs([]);
      fetchMigrationTasks();
    } catch (error) {
      console.error("Error starting migration:", error);
      toast.error("Failed to start migration");
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'Running': { variant: 'default', className: 'bg-emerald-500 hover:bg-emerald-600', icon: CheckCircle },
      'Stopped': { variant: 'secondary', className: 'bg-slate-500 hover:bg-slate-600', icon: XCircle },
      'pending': { variant: 'outline', className: 'border-amber-500 text-amber-600', icon: Clock },
      'pre_migration': { variant: 'default', className: 'bg-blue-500 hover:bg-blue-600', icon: RefreshCw },
      'migrating': { variant: 'default', className: 'bg-purple-500 hover:bg-purple-600', icon: RefreshCw },
      'post_migration': { variant: 'default', className: 'bg-indigo-500 hover:bg-indigo-600', icon: RefreshCw },
      'completed': { variant: 'default', className: 'bg-emerald-500 hover:bg-emerald-600', icon: CheckCircle },
      'failed': { variant: 'destructive', className: 'bg-rose-500 hover:bg-rose-600', icon: XCircle }
    };

    const config = statusConfig[status] || { variant: 'outline', className: '', icon: AlertCircle };
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className={`${config.className} text-white flex items-center gap-1`}>
        <Icon className="w-3 h-3" />
        {status}
      </Badge>
    );
  };

  const currentEnvironment = environments.find(e => e.id === selectedEnvironment);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="border-b bg-white/80 backdrop-blur-sm shadow-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-lg shadow-lg">
                <Server className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-700 to-indigo-700 bg-clip-text text-transparent" data-testid="page-title">
                  Migration Center
                </h1>
                <p className="text-sm text-slate-600">VMware vCenter to OpenShift Virtualization</p>
              </div>
            </div>
            
            <Button 
              variant="outline" 
              size="sm"
              onClick={fetchMigrationTasks}
              data-testid="refresh-tasks-btn"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh Tasks
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main VM List */}
          <div className="lg:col-span-2">
            <Card className="shadow-lg border-slate-200">
              <CardHeader className="bg-gradient-to-r from-slate-50 to-blue-50">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl" data-testid="vm-card-title">Virtual Machines</CardTitle>
                    <CardDescription>Select VMs to migrate to OpenShift</CardDescription>
                  </div>
                  <Select value={selectedEnvironment} onValueChange={setSelectedEnvironment}>
                    <SelectTrigger className="w-[280px]" data-testid="environment-select">
                      <SelectValue placeholder="Select environment" />
                    </SelectTrigger>
                    <SelectContent>
                      {environments.map(env => (
                        <SelectItem key={env.id} value={env.id} data-testid={`env-option-${env.id}`}>
                          {env.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {currentEnvironment && (
                  <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center gap-2 text-sm">
                      <Globe className="w-4 h-4 text-blue-600" />
                      <span className="font-medium text-blue-900">vCenter Host:</span>
                      <span className="text-blue-700">{currentEnvironment.vcenter_host}</span>
                    </div>
                  </div>
                )}
              </CardHeader>
              
              <CardContent className="pt-6">
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Checkbox 
                          checked={selectedVMs.length === vms.length && vms.length > 0}
                          onCheckedChange={handleSelectAll}
                          data-testid="select-all-checkbox"
                        />
                        <span className="text-sm font-medium text-slate-700">
                          {selectedVMs.length > 0 ? `${selectedVMs.length} selected` : 'Select all'}
                        </span>
                      </div>
                      
                      <Button 
                        onClick={startMigration}
                        disabled={selectedVMs.length === 0 || loading}
                        className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                        data-testid="migrate-selected-btn"
                      >
                        <Server className="w-4 h-4 mr-2" />
                        Migrate Selected ({selectedVMs.length})
                      </Button>
                    </div>

                    <div className="border rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-slate-50">
                            <TableHead className="w-12"></TableHead>
                            <TableHead className="font-semibold">VM Name</TableHead>
                            <TableHead className="font-semibold">Status</TableHead>
                            <TableHead className="font-semibold">CPU</TableHead>
                            <TableHead className="font-semibold">Memory</TableHead>
                            <TableHead className="font-semibold">Storage</TableHead>
                            <TableHead className="font-semibold">OS</TableHead>
                            <TableHead className="font-semibold">IP Address</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {vms.map(vm => (
                            <TableRow 
                              key={vm.id} 
                              className="hover:bg-blue-50/50 transition-colors"
                              data-testid={`vm-row-${vm.id}`}
                            >
                              <TableCell>
                                <Checkbox 
                                  checked={selectedVMs.includes(vm.id)}
                                  onCheckedChange={() => handleVMSelect(vm.id)}
                                  data-testid={`vm-checkbox-${vm.id}`}
                                />
                              </TableCell>
                              <TableCell className="font-medium">{vm.name}</TableCell>
                              <TableCell>{getStatusBadge(vm.status)}</TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  <Cpu className="w-4 h-4 text-slate-500" />
                                  {vm.cpu}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  <MemoryStick className="w-4 h-4 text-slate-500" />
                                  {vm.memory_gb} GB
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  <HardDrive className="w-4 h-4 text-slate-500" />
                                  {vm.storage_gb} GB
                                </div>
                              </TableCell>
                              <TableCell className="text-sm text-slate-600">{vm.os}</TableCell>
                              <TableCell className="text-sm font-mono text-slate-600">{vm.ip_address || 'N/A'}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Migration Tasks Sidebar */}
          <div>
            <Card className="shadow-lg border-slate-200">
              <CardHeader className="bg-gradient-to-r from-slate-50 to-indigo-50">
                <CardTitle className="text-lg" data-testid="tasks-card-title">Recent Migrations</CardTitle>
                <CardDescription>Track migration progress</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <ScrollArea className="h-[600px]">
                  {migrationTasks.length === 0 ? (
                    <div className="text-center py-8 text-slate-500">
                      <AlertCircle className="w-12 h-12 mx-auto mb-3 text-slate-400" />
                      <p>No migration tasks yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {migrationTasks.map(task => (
                        <div 
                          key={task.id} 
                          className="p-4 border rounded-lg hover:border-blue-400 hover:shadow-md transition-all cursor-pointer bg-white"
                          onClick={() => {
                            setSelectedTask(task);
                            setShowTaskDialog(true);
                          }}
                          data-testid={`task-item-${task.id}`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-slate-500">
                              {new Date(task.created_at).toLocaleString()}
                            </span>
                            {getStatusBadge(task.status)}
                          </div>
                          <div className="space-y-1">
                            {task.vm_names.map((name, idx) => (
                              <div key={idx} className="text-sm font-medium text-slate-700 flex items-center gap-2">
                                <Server className="w-3 h-3 text-slate-400" />
                                {name}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Migration Task Details Dialog */}
      <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh]" data-testid="task-details-dialog">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Migration Task Details
              {selectedTask && getStatusBadge(selectedTask.status)}
            </DialogTitle>
            <DialogDescription>
              Task ID: {selectedTask?.id}
            </DialogDescription>
          </DialogHeader>
          
          {selectedTask && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-1">Virtual Machines</p>
                  <div className="space-y-1">
                    {selectedTask.vm_names.map((name, idx) => (
                      <div key={idx} className="text-sm font-medium flex items-center gap-2">
                        <Server className="w-3 h-3 text-blue-600" />
                        {name}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-1">Created At</p>
                  <p className="text-sm">{new Date(selectedTask.created_at).toLocaleString()}</p>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700">Migration Pipeline Status</p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <span className="text-sm font-medium">Pre-Migration Tasks</span>
                    {selectedTask.pre_migration_status === 'completed' 
                      ? <Badge className="bg-emerald-500"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>
                      : <Badge variant="outline"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
                    }
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <span className="text-sm font-medium">Migration</span>
                    {selectedTask.migration_status === 'completed' 
                      ? <Badge className="bg-emerald-500"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>
                      : <Badge variant="outline"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
                    }
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <span className="text-sm font-medium">Post-Migration Tasks</span>
                    {selectedTask.post_migration_status === 'completed' 
                      ? <Badge className="bg-emerald-500"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>
                      : <Badge variant="outline"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
                    }
                  </div>
                </div>
              </div>

              {selectedTask.error_message && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg">
                  <p className="text-sm font-medium text-rose-800 mb-1">Error</p>
                  <p className="text-sm text-rose-700">{selectedTask.error_message}</p>
                </div>
              )}

              <Separator />

              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">Task Logs</p>
                <ScrollArea className="h-[200px] border rounded-lg p-3 bg-slate-50">
                  <div className="space-y-1 font-mono text-xs">
                    {selectedTask.logs.map((log, idx) => (
                      <div key={idx} className="text-slate-700">{log}</div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default App;

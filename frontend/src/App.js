import { useState, useEffect, createContext, useContext } from "react";
import "@/App.css";
import axios from "axios";
import Settings from "./Settings";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Server, HardDrive, Cpu, MemoryStick, Globe, RefreshCw, CheckCircle, XCircle, Clock, AlertCircle, Search, Filter, X, LogOut, User, Shield, Settings as SettingsIcon } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Authentication Context
const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetchCurrentUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchCurrentUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password) => {
    const response = await axios.post(`${API}/auth/login`, { username, password });
    const { access_token, user: userData } = response.data;
    setToken(access_token);
    setUser(userData);
    localStorage.setItem('token', access_token);
    return userData;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => useContext(AuthContext);

// Login Component
const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(username, password);
      toast.success('Login successful!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Card className="shadow-2xl border-slate-700 bg-slate-800/50 backdrop-blur-sm">
          <CardHeader className="space-y-4 text-center">
            <div className="flex justify-center">
              <div className="p-3 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl shadow-lg">
                <Server className="w-12 h-12 text-white" />
              </div>
            </div>
            <div>
              <CardTitle className="text-3xl font-bold text-white" data-testid="login-title">
                Virtualization Manager
              </CardTitle>
              <CardDescription className="text-slate-400 mt-2">
                Sign in to manage VM migrations
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-300 mb-2 block">
                  Username
                </label>
                <Input
                  type="text"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="bg-slate-900/50 border-slate-600 text-white placeholder:text-slate-500"
                  data-testid="username-input"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-300 mb-2 block">
                  Password
                </label>
                <Input
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="bg-slate-900/50 border-slate-600 text-white placeholder:text-slate-500"
                  data-testid="password-input"
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                data-testid="login-button"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
            
            <div className="mt-6 p-4 bg-slate-900/50 rounded-lg border border-slate-700">
              {/*<p className="text-xs text-slate-400 mb-2 font-semibold">Demo Credentials:</p>*/}
              <div className="space-y-1 text-xs text-slate-500">
                {/*<p><span className="font-mono text-blue-400">admin</span> / <span className="font-mono text-blue-400">admin123</span> (Admin)</p>*/}
                {/*<p><span className="font-mono text-emerald-400">user</span> / <span className="font-mono text-emerald-400">user123</span> (User)</p>*/}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Dashboard Component
const Dashboard = () => {
  const { user, logout, token } = useAuth();
  const [showSettings, setShowSettings] = useState(false);
  const [environments, setEnvironments] = useState([]);
  const [selectedEnvironment, setSelectedEnvironment] = useState("");
  const [vms, setVms] = useState([]);
  const [filteredVMs, setFilteredVMs] = useState([]);
  const [selectedVMs, setSelectedVMs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [migrationTasks, setMigrationTasks] = useState([]);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [pollingInterval, setPollingInterval] = useState(null);
  
  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [osFilter, setOSFilter] = useState("all");
  const [cpuFilter, setCPUFilter] = useState("all");
  const [memoryFilter, setMemoryFilter] = useState("all");

  const axiosConfig = {
    headers: { Authorization: `Bearer ${token}` }
  };

  useEffect(() => {
    fetchEnvironments();
    fetchMigrationTasks();
  }, []);

  useEffect(() => {
    if (selectedEnvironment) {
      fetchVMs(selectedEnvironment);
      setSelectedVMs([]);
    }
  }, [selectedEnvironment]);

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

  // Apply filters
  useEffect(() => {
    let filtered = [...vms];

    if (searchQuery) {
      filtered = filtered.filter(vm => 
        vm.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vm.ip_address?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(vm => vm.status.toLowerCase() === statusFilter.toLowerCase());
    }

    if (osFilter !== "all") {
      filtered = filtered.filter(vm => vm.os.toLowerCase().includes(osFilter.toLowerCase()));
    }

    if (cpuFilter !== "all") {
      if (cpuFilter === "2") filtered = filtered.filter(vm => vm.cpu === 2);
      if (cpuFilter === "4") filtered = filtered.filter(vm => vm.cpu === 4);
      if (cpuFilter === "8+") filtered = filtered.filter(vm => vm.cpu >= 8);
    }

    if (memoryFilter !== "all") {
      if (memoryFilter === "small") filtered = filtered.filter(vm => vm.memory_gb < 8);
      if (memoryFilter === "medium") filtered = filtered.filter(vm => vm.memory_gb >= 8 && vm.memory_gb < 16);
      if (memoryFilter === "large") filtered = filtered.filter(vm => vm.memory_gb >= 16 && vm.memory_gb < 32);
      if (memoryFilter === "xlarge") filtered = filtered.filter(vm => vm.memory_gb >= 32);
    }

    setFilteredVMs(filtered);
  }, [vms, searchQuery, statusFilter, osFilter, cpuFilter, memoryFilter]);

  const fetchEnvironments = async () => {
    try {
      const response = await axios.get(`${API}/environments`, axiosConfig);
      setEnvironments(response.data);
      if (response.data.length > 0) {
        setSelectedEnvironment(response.data[0].id);
      }
    } catch (error) {
      console.error("Error fetching environments:", error);
      toast.error("Failed to fetch environments");
    }
  };

  const fetchVMs = async (environmentId) => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/vms?environment_id=${environmentId}`, axiosConfig);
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
      const response = await axios.get(`${API}/migration-tasks`, axiosConfig);
      setMigrationTasks(response.data);
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  };

  const fetchTaskStatus = async (taskId) => {
    try {
      const response = await axios.get(`${API}/migration-status/${taskId}`, axiosConfig);
      setSelectedTask(response.data);
      fetchMigrationTasks();
    } catch (error) {
      console.error("Error fetching task status:", error);
    }
  };

  const handleVMSelect = (vmId) => {
    setSelectedVMs(prev => 
      prev.includes(vmId) ? prev.filter(id => id !== vmId) : [...prev, vmId]
    );
  };

  const handleSelectAll = () => {
    if (selectedVMs.length === filteredVMs.length) {
      setSelectedVMs([]);
    } else {
      setSelectedVMs(filteredVMs.map(vm => vm.id));
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setOSFilter("all");
    setCPUFilter("all");
    setMemoryFilter("all");
  };

  const hasActiveFilters = searchQuery || statusFilter !== "all" || osFilter !== "all" || cpuFilter !== "all" || memoryFilter !== "all";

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
      }, axiosConfig);
      
      toast.success(`Migration started for ${response.data.vm_names.length} VM(s)`);
      
      const taskId = response.data.task_id;
      const taskResponse = await axios.get(`${API}/migration-status/${taskId}`, axiosConfig);
      setSelectedTask(taskResponse.data);
      setShowTaskDialog(true);
      
      setSelectedVMs([]);
      fetchMigrationTasks();
    } catch (error) {
      console.error("Error starting migration:", error);
      toast.error(error.response?.data?.detail || "Failed to start migration");
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'Running': { variant: 'default', className: 'bg-emerald-500 hover:bg-emerald-600', icon: CheckCircle },
      'Stopped': { variant: 'secondary', className: 'bg-slate-500 hover:bg-slate-600', icon: XCircle },
      'pending': { variant: 'outline', className: 'border-amber-500 text-amber-400 bg-amber-500/10', icon: Clock },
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

  // If Settings is open, show Settings component
  if (showSettings) {
    return <Settings token={token} onBack={() => setShowSettings(false)} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="border-b border-slate-700 bg-slate-900/80 backdrop-blur-sm shadow-lg">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-lg shadow-lg">
                <Server className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent" data-testid="page-title">
                  Virtualization Manager
                </h1>
                <p className="text-sm text-slate-400">VMware vCenter to OpenShift Virtualization</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {user?.role === 'admin' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSettings(true)}
                  className="border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white"
                  data-testid="settings-btn"
                >
                  <SettingsIcon className="w-4 h-4 mr-2" />
                  Settings
                </Button>
              )}
              
              <div className="flex items-center gap-3 px-4 py-2 bg-slate-800/50 rounded-lg border border-slate-700">
                {user?.role === 'admin' ? (
                  <Shield className="w-4 h-4 text-blue-400" />
                ) : (
                  <User className="w-4 h-4 text-emerald-400" />
                )}
                <div className="text-sm">
                  <p className="text-white font-medium">{user?.full_name || user?.username}</p>
                  <p className="text-slate-400 text-xs capitalize">{user?.role}</p>
                </div>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={logout}
                className="border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white"
                data-testid="logout-btn"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main VM List */}
          <div className="lg:col-span-2">
            <Card className="shadow-lg border-slate-700 bg-slate-800/50 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-slate-800/80 to-slate-900/80">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl text-white" data-testid="vm-card-title">Virtual Machines</CardTitle>
                    <CardDescription className="text-slate-400">Select VMs to migrate to OpenShift</CardDescription>
                  </div>
                  <Select value={selectedEnvironment} onValueChange={setSelectedEnvironment}>
                    <SelectTrigger className="w-[280px] bg-slate-900/50 border-slate-600 text-white" data-testid="environment-select">
                      <SelectValue placeholder="Select environment" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-700">
                      {environments.map(env => (
                        <SelectItem key={env.id} value={env.id} data-testid={`env-option-${env.id}`} className="text-white focus:bg-slate-800">
                          {env.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {currentEnvironment && (
                  <div className="mt-3 p-3 bg-blue-900/30 border border-blue-700/50 rounded-lg">
                    <div className="flex items-center gap-2 text-sm">
                      <Globe className="w-4 h-4 text-blue-400" />
                      <span className="font-medium text-blue-300">vCenter Host:</span>
                      <span className="text-blue-200">{currentEnvironment.vcenter_host}</span>
                    </div>
                  </div>
                )}

                {/* Search and Filters */}
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        placeholder="Search VMs by name or IP..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 bg-slate-900/50 border-slate-600 text-white placeholder:text-slate-500"
                        data-testid="search-input"
                      />
                    </div>
                    {hasActiveFilters && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearFilters}
                        className="border-slate-600 text-slate-300 hover:bg-slate-800"
                        data-testid="clear-filters-btn"
                      >
                        <X className="w-4 h-4 mr-1" />
                        Clear
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-4 gap-3">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="bg-slate-900/50 border-slate-600 text-white" data-testid="status-filter">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-slate-700">
                        <SelectItem value="all" className="text-white">All Status</SelectItem>
                        <SelectItem value="running" className="text-white">Running</SelectItem>
                        <SelectItem value="stopped" className="text-white">Stopped</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={osFilter} onValueChange={setOSFilter}>
                      <SelectTrigger className="bg-slate-900/50 border-slate-600 text-white" data-testid="os-filter">
                        <SelectValue placeholder="OS" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-slate-700">
                        <SelectItem value="all" className="text-white">All OS</SelectItem>
                        <SelectItem value="red hat" className="text-white">RHEL</SelectItem>
                        <SelectItem value="centos" className="text-white">CentOS</SelectItem>
                        <SelectItem value="ubuntu" className="text-white">Ubuntu</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={cpuFilter} onValueChange={setCPUFilter}>
                      <SelectTrigger className="bg-slate-900/50 border-slate-600 text-white" data-testid="cpu-filter">
                        <SelectValue placeholder="CPU" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-slate-700">
                        <SelectItem value="all" className="text-white">All CPUs</SelectItem>
                        <SelectItem value="2" className="text-white">2 Cores</SelectItem>
                        <SelectItem value="4" className="text-white">4 Cores</SelectItem>
                        <SelectItem value="8+" className="text-white">8+ Cores</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={memoryFilter} onValueChange={setMemoryFilter}>
                      <SelectTrigger className="bg-slate-900/50 border-slate-600 text-white" data-testid="memory-filter">
                        <SelectValue placeholder="Memory" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-slate-700">
                        <SelectItem value="all" className="text-white">All Memory</SelectItem>
                        <SelectItem value="small" className="text-white">&lt; 8GB</SelectItem>
                        <SelectItem value="medium" className="text-white">8-16GB</SelectItem>
                        <SelectItem value="large" className="text-white">16-32GB</SelectItem>
                        <SelectItem value="xlarge" className="text-white">&gt; 32GB</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="pt-6">
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Checkbox 
                          checked={selectedVMs.length === filteredVMs.length && filteredVMs.length > 0}
                          onCheckedChange={handleSelectAll}
                          className="border-slate-600 data-[state=checked]:bg-blue-600"
                          data-testid="select-all-checkbox"
                        />
                        <span className="text-sm font-medium text-slate-300">
                          {selectedVMs.length > 0 ? `${selectedVMs.length} selected` : 'Select all'}
                        </span>
                        <span className="text-xs text-slate-500">({filteredVMs.length} of {vms.length} shown)</span>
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

                    {filteredVMs.length === 0 ? (
                      <div className="text-center py-12">
                        <Filter className="w-12 h-12 mx-auto mb-3 text-slate-600" />
                        <p className="text-slate-400">No VMs match your filters</p>
                      </div>
                    ) : (
                      <div className="border border-slate-700 rounded-lg overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-slate-900/50 hover:bg-slate-900/50 border-slate-700">
                              <TableHead className="w-12"></TableHead>
                              <TableHead className="font-semibold text-slate-300">VM Name</TableHead>
                              <TableHead className="font-semibold text-slate-300">Status</TableHead>
                              <TableHead className="font-semibold text-slate-300">CPU</TableHead>
                              <TableHead className="font-semibold text-slate-300">Memory</TableHead>
                              <TableHead className="font-semibold text-slate-300">Storage</TableHead>
                              <TableHead className="font-semibold text-slate-300">OS</TableHead>
                              <TableHead className="font-semibold text-slate-300">IP Address</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filteredVMs.map(vm => (
                              <TableRow 
                                key={vm.id} 
                                className="hover:bg-slate-800/50 transition-colors border-slate-700"
                                data-testid={`vm-row-${vm.id}`}
                              >
                                <TableCell>
                                  <Checkbox 
                                    checked={selectedVMs.includes(vm.id)}
                                    onCheckedChange={() => handleVMSelect(vm.id)}
                                    className="border-slate-600 data-[state=checked]:bg-blue-600"
                                    data-testid={`vm-checkbox-${vm.id}`}
                                  />
                                </TableCell>
                                <TableCell className="font-medium text-white">{vm.name}</TableCell>
                                <TableCell>{getStatusBadge(vm.status)}</TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1 text-slate-300">
                                    <Cpu className="w-4 h-4 text-slate-500" />
                                    {vm.cpu}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1 text-slate-300">
                                    <MemoryStick className="w-4 h-4 text-slate-500" />
                                    {vm.memory_gb} GB
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1 text-slate-300">
                                    <HardDrive className="w-4 h-4 text-slate-500" />
                                    {vm.storage_gb} GB
                                  </div>
                                </TableCell>
                                <TableCell className="text-sm text-slate-400">{vm.os}</TableCell>
                                <TableCell className="text-sm font-mono text-slate-400">{vm.ip_address || 'N/A'}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Migration Tasks Sidebar */}
          <div>
            <Card className="shadow-lg border-slate-700 bg-slate-800/50 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-slate-800/80 to-slate-900/80">
                <CardTitle className="text-lg text-white" data-testid="tasks-card-title">Recent Migrations</CardTitle>
                <CardDescription className="text-slate-400">Track migration progress</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <ScrollArea className="h-[600px]">
                  {migrationTasks.length === 0 ? (
                    <div className="text-center py-8 text-slate-500">
                      <AlertCircle className="w-12 h-12 mx-auto mb-3 text-slate-600" />
                      <p>No migration tasks yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {migrationTasks.map(task => (
                        <div 
                          key={task.id} 
                          className="p-4 border border-slate-700 rounded-lg hover:border-blue-600 hover:shadow-md transition-all cursor-pointer bg-slate-900/30"
                          onClick={() => {
                            setSelectedTask(task);
                            setShowTaskDialog(true);
                          }}
                          data-testid={`task-item-${task.id}`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-slate-400">
                              {new Date(task.created_at).toLocaleString()}
                            </span>
                            {getStatusBadge(task.status)}
                          </div>
                          {user?.role === 'admin' && (
                            <div className="text-xs text-slate-500 mb-2">
                              By: {task.created_by}
                            </div>
                          )}
                          <div className="space-y-1">
                            {task.vm_names.map((name, idx) => (
                              <div key={idx} className="text-sm font-medium text-slate-300 flex items-center gap-2">
                                <Server className="w-3 h-3 text-slate-500" />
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
        <DialogContent className="max-w-2xl max-h-[80vh] bg-slate-900 border-slate-700" data-testid="task-details-dialog">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              Migration Task Details
              {selectedTask && getStatusBadge(selectedTask.status)}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Task ID: {selectedTask?.id}
            </DialogDescription>
          </DialogHeader>
          
          {selectedTask && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-400 mb-1">Virtual Machines</p>
                  <div className="space-y-1">
                    {selectedTask.vm_names.map((name, idx) => (
                      <div key={idx} className="text-sm font-medium flex items-center gap-2 text-white">
                        <Server className="w-3 h-3 text-blue-400" />
                        {name}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-400 mb-1">Created By</p>
                  <p className="text-sm text-white">{selectedTask.created_by}</p>
                  <p className="text-sm font-medium text-slate-400 mt-2 mb-1">Created At</p>
                  <p className="text-sm text-white">{new Date(selectedTask.created_at).toLocaleString()}</p>
                </div>
              </div>

              <Separator className="bg-slate-700" />

              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-300">Migration Pipeline Status</p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                    <span className="text-sm font-medium text-slate-300">Pre-Migration Tasks</span>
                    {selectedTask.pre_migration_status === 'completed' 
                      ? <Badge className="bg-emerald-500"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>
                      : <Badge variant="outline" className="border-slate-600 text-slate-400"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
                    }
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                    <span className="text-sm font-medium text-slate-300">Migration</span>
                    {selectedTask.migration_status === 'completed' 
                      ? <Badge className="bg-emerald-500"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>
                      : <Badge variant="outline" className="border-slate-600 text-slate-400"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
                    }
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                    <span className="text-sm font-medium text-slate-300">Post-Migration Tasks</span>
                    {selectedTask.post_migration_status === 'completed' 
                      ? <Badge className="bg-emerald-500"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>
                      : <Badge variant="outline" className="border-slate-600 text-slate-400"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
                    }
                  </div>
                </div>
              </div>

              {selectedTask.error_message && (
                <div className="p-3 bg-rose-900/30 border border-rose-700/50 rounded-lg">
                  <p className="text-sm font-medium text-rose-400 mb-1">Error</p>
                  <p className="text-sm text-rose-300">{selectedTask.error_message}</p>
                </div>
              )}

              <Separator className="bg-slate-700" />

              <div>
                <p className="text-sm font-medium text-slate-300 mb-2">Task Logs</p>
                <ScrollArea className="h-[200px] border border-slate-700 rounded-lg p-3 bg-slate-950">
                  <div className="space-y-1 font-mono text-xs">
                    {selectedTask.logs.map((log, idx) => (
                      <div key={idx} className="text-slate-300">{log}</div>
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
};

function App() {
  return (
    <AuthProvider>
      <AuthContent />
    </AuthProvider>
  );
}

const AuthContent = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return user ? <Dashboard /> : <LoginPage />;
};

export default App;
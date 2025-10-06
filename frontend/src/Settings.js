import { useState, useEffect } from "react";
import axios from "axios";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Server, Plus, Edit, Trash2, Save, X, Settings as SettingsIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Settings = ({ token, onBack }) => {
  const [activeTab, setActiveTab] = useState("vcenter");
  
  // vCenter State
  const [vcenterConfigs, setVcenterConfigs] = useState([]);
  const [showVCenterDialog, setShowVCenterDialog] = useState(false);
  const [editingVCenter, setEditingVCenter] = useState(null);
  const [vcenterForm, setVcenterForm] = useState({
    name: "",
    vcenter_host: "",
    username: "",
    password: "",
    description: "",
    datacenter: ""
  });

  // OpenShift State
  const [openshiftConfig, setOpenshiftConfig] = useState({
    api_url: "",
    token: "",
    namespace: "default",
    verify_ssl: false
  });

  // Ansible State
  const [ansibleConfig, setAnsibleConfig] = useState({
    host: "",
    username: "",
    playbook_path: "",
    ssh_key_path: ""
  });

  const [loading, setLoading] = useState(false);

  const axiosConfig = {
    headers: { Authorization: `Bearer ${token}` }
  };

  useEffect(() => {
    fetchVCenterConfigs();
    fetchOpenshiftConfig();
    fetchAnsibleConfig();
  }, []);

  // ==================== vCenter Functions ====================

  const fetchVCenterConfigs = async () => {
    try {
      const response = await axios.get(`${API}/settings/vcenter`, axiosConfig);
      setVcenterConfigs(response.data);
    } catch (error) {
      console.error("Error fetching vCenter configs:", error);
      toast.error("Failed to fetch vCenter configurations");
    }
  };

  const handleVCenterSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingVCenter) {
        // Update existing
        await axios.put(
          `${API}/settings/vcenter/${editingVCenter.id}`,
          vcenterForm,
          axiosConfig
        );
        toast.success("vCenter configuration updated successfully");
      } else {
        // Create new
        await axios.post(`${API}/settings/vcenter`, vcenterForm, axiosConfig);
        toast.success("vCenter configuration created successfully");
      }

      setShowVCenterDialog(false);
      resetVCenterForm();
      fetchVCenterConfigs();
    } catch (error) {
      console.error("Error saving vCenter config:", error);
      toast.error(error.response?.data?.detail || "Failed to save configuration");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteVCenter = async (id) => {
    if (!window.confirm("Are you sure you want to delete this configuration?")) {
      return;
    }

    try {
      await axios.delete(`${API}/settings/vcenter/${id}`, axiosConfig);
      toast.success("Configuration deleted successfully");
      fetchVCenterConfigs();
    } catch (error) {
      console.error("Error deleting config:", error);
      toast.error("Failed to delete configuration");
    }
  };

  const openVCenterDialog = (config = null) => {
    if (config) {
      setEditingVCenter(config);
      setVcenterForm({
        name: config.name,
        vcenter_host: config.vcenter_host,
        username: config.username || "",
        password: "",
        description: config.description || "",
        datacenter: config.datacenter || ""
      });
    } else {
      resetVCenterForm();
    }
    setShowVCenterDialog(true);
  };

  const resetVCenterForm = () => {
    setEditingVCenter(null);
    setVcenterForm({
      name: "",
      vcenter_host: "",
      username: "",
      password: "",
      description: "",
      datacenter: ""
    });
  };

  // ==================== OpenShift Functions ====================

  const fetchOpenshiftConfig = async () => {
    try {
      const response = await axios.get(`${API}/settings/openshift`, axiosConfig);
      setOpenshiftConfig(response.data);
    } catch (error) {
      console.error("Error fetching OpenShift config:", error);
    }
  };

  const handleOpenshiftSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.put(`${API}/settings/openshift`, openshiftConfig, axiosConfig);
      toast.success("OpenShift configuration updated successfully");
    } catch (error) {
      console.error("Error saving OpenShift config:", error);
      toast.error("Failed to save OpenShift configuration");
    } finally {
      setLoading(false);
    }
  };

  // ==================== Ansible Functions ====================

  const fetchAnsibleConfig = async () => {
    try {
      const response = await axios.get(`${API}/settings/ansible`, axiosConfig);
      setAnsibleConfig(response.data);
    } catch (error) {
      console.error("Error fetching Ansible config:", error);
    }
  };

  const handleAnsibleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.put(`${API}/settings/ansible`, ansibleConfig, axiosConfig);
      toast.success("Ansible configuration updated successfully");
    } catch (error) {
      console.error("Error saving Ansible config:", error);
      toast.error("Failed to save Ansible configuration");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="border-b border-slate-700 bg-slate-900/80 backdrop-blur-sm shadow-lg">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-lg shadow-lg">
                <SettingsIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                  Settings
                </h1>
                <p className="text-sm text-slate-400">Configure vCenter, OpenShift, and Ansible</p>
              </div>
            </div>

            <Button
              variant="outline"
              onClick={onBack}
              className="border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white"
              data-testid="back-to-dashboard-btn"
            >
              <X className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        <Card className="shadow-lg border-slate-700 bg-slate-800/50 backdrop-blur-sm">
          <CardContent className="pt-6">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3 bg-slate-900/50">
                <TabsTrigger value="vcenter" className="data-[state=active]:bg-blue-600">
                  vCenter Environments
                </TabsTrigger>
                <TabsTrigger value="openshift" className="data-[state=active]:bg-blue-600">
                  OpenShift
                </TabsTrigger>
                <TabsTrigger value="ansible" className="data-[state=active]:bg-blue-600">
                  Ansible
                </TabsTrigger>
              </TabsList>

              {/* vCenter Tab */}
              <TabsContent value="vcenter" className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-white">vCenter Environments</h3>
                    <p className="text-sm text-slate-400">Manage your VMware vCenter connections</p>
                  </div>
                  <Button
                    onClick={() => openVCenterDialog()}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                    data-testid="add-vcenter-btn"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add vCenter
                  </Button>
                </div>

                <div className="border border-slate-700 rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-900/50 hover:bg-slate-900/50 border-slate-700">
                        <TableHead className="text-slate-300">Name</TableHead>
                        <TableHead className="text-slate-300">Host</TableHead>
                        <TableHead className="text-slate-300">Username</TableHead>
                        <TableHead className="text-slate-300">Description</TableHead>
                        <TableHead className="text-slate-300">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {vcenterConfigs.map((config) => (
                        <TableRow key={config.id} className="border-slate-700 hover:bg-slate-800/50">
                          <TableCell className="font-medium text-white">{config.name}</TableCell>
                          <TableCell className="text-slate-300">{config.vcenter_host}</TableCell>
                          <TableCell className="text-slate-300">{config.username || "N/A"}</TableCell>
                          <TableCell className="text-slate-400">{config.description || "—"}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openVCenterDialog(config)}
                                className="border-slate-600 text-slate-300 hover:bg-slate-700"
                                data-testid={`edit-vcenter-${config.id}`}
                              >
                                <Edit className="w-3 h-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteVCenter(config.id)}
                                className="border-rose-600 text-rose-400 hover:bg-rose-900/50"
                                data-testid={`delete-vcenter-${config.id}`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              {/* OpenShift Tab */}
              <TabsContent value="openshift" className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-1">OpenShift Virtualization</h3>
                  <p className="text-sm text-slate-400">Configure your OpenShift cluster connection</p>
                </div>

                <form onSubmit={handleOpenshiftSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="openshift-api-url" className="text-slate-300">API URL</Label>
                      <Input
                        id="openshift-api-url"
                        placeholder="https://api.openshift.example.com:6443"
                        value={openshiftConfig.api_url}
                        onChange={(e) => setOpenshiftConfig({ ...openshiftConfig, api_url: e.target.value })}
                        className="bg-slate-900/50 border-slate-600 text-white"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="openshift-namespace" className="text-slate-300">Namespace</Label>
                      <Input
                        id="openshift-namespace"
                        placeholder="default"
                        value={openshiftConfig.namespace}
                        onChange={(e) => setOpenshiftConfig({ ...openshiftConfig, namespace: e.target.value })}
                        className="bg-slate-900/50 border-slate-600 text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="openshift-token" className="text-slate-300">API Token</Label>
                    <Textarea
                      id="openshift-token"
                      placeholder="Enter your OpenShift API token"
                      value={openshiftConfig.token}
                      onChange={(e) => setOpenshiftConfig({ ...openshiftConfig, token: e.target.value })}
                      className="bg-slate-900/50 border-slate-600 text-white font-mono text-xs"
                      rows={4}
                      required
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="verify-ssl"
                      checked={openshiftConfig.verify_ssl}
                      onCheckedChange={(checked) => setOpenshiftConfig({ ...openshiftConfig, verify_ssl: checked })}
                      className="border-slate-600 data-[state=checked]:bg-blue-600"
                    />
                    <Label htmlFor="verify-ssl" className="text-slate-300">Verify SSL Certificate</Label>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                    data-testid="save-openshift-btn"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {loading ? "Saving..." : "Save Configuration"}
                  </Button>
                </form>
              </TabsContent>

              {/* Ansible Tab */}
              <TabsContent value="ansible" className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-1">Ansible Configuration</h3>
                  <p className="text-sm text-slate-400">Configure Ansible control machine for migration tasks</p>
                </div>

                <form onSubmit={handleAnsibleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="ansible-host" className="text-slate-300">Ansible Host</Label>
                      <Input
                        id="ansible-host"
                        placeholder="ansible-control.example.com"
                        value={ansibleConfig.host}
                        onChange={(e) => setAnsibleConfig({ ...ansibleConfig, host: e.target.value })}
                        className="bg-slate-900/50 border-slate-600 text-white"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="ansible-username" className="text-slate-300">Username</Label>
                      <Input
                        id="ansible-username"
                        placeholder="ansible"
                        value={ansibleConfig.username}
                        onChange={(e) => setAnsibleConfig({ ...ansibleConfig, username: e.target.value })}
                        className="bg-slate-900/50 border-slate-600 text-white"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="playbook-path" className="text-slate-300">Playbook Path</Label>
                    <Input
                      id="playbook-path"
                      placeholder="/opt/ansible/playbooks"
                      value={ansibleConfig.playbook_path}
                      onChange={(e) => setAnsibleConfig({ ...ansibleConfig, playbook_path: e.target.value })}
                      className="bg-slate-900/50 border-slate-600 text-white"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ssh-key-path" className="text-slate-300">SSH Key Path (Optional)</Label>
                    <Input
                      id="ssh-key-path"
                      placeholder="/home/user/.ssh/id_rsa"
                      value={ansibleConfig.ssh_key_path}
                      onChange={(e) => setAnsibleConfig({ ...ansibleConfig, ssh_key_path: e.target.value })}
                      className="bg-slate-900/50 border-slate-600 text-white"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                    data-testid="save-ansible-btn"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {loading ? "Saving..." : "Save Configuration"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* vCenter Dialog */}
      <Dialog open={showVCenterDialog} onOpenChange={setShowVCenterDialog}>
        <DialogContent className="max-w-2xl bg-slate-900 border-slate-700" data-testid="vcenter-dialog">
          <DialogHeader>
            <DialogTitle className="text-white">
              {editingVCenter ? "Edit vCenter Configuration" : "Add vCenter Configuration"}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Configure your VMware vCenter connection details
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleVCenterSubmit}>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="vcenter-name" className="text-slate-300">Name *</Label>
                  <Input
                    id="vcenter-name"
                    placeholder="Production vCenter"
                    value={vcenterForm.name}
                    onChange={(e) => setVcenterForm({ ...vcenterForm, name: e.target.value })}
                    className="bg-slate-950 border-slate-600 text-white"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="vcenter-host" className="text-slate-300">vCenter Host *</Label>
                  <Input
                    id="vcenter-host"
                    placeholder="vcenter.example.com"
                    value={vcenterForm.vcenter_host}
                    onChange={(e) => setVcenterForm({ ...vcenterForm, vcenter_host: e.target.value })}
                    className="bg-slate-950 border-slate-600 text-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="vcenter-username" className="text-slate-300">Username *</Label>
                  <Input
                    id="vcenter-username"
                    placeholder="administrator@vsphere.local"
                    value={vcenterForm.username}
                    onChange={(e) => setVcenterForm({ ...vcenterForm, username: e.target.value })}
                    className="bg-slate-950 border-slate-600 text-white"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="vcenter-password" className="text-slate-300">Password *</Label>
                  <Input
                    id="vcenter-password"
                    type="password"
                    placeholder={editingVCenter ? "Leave blank to keep current" : "Enter password"}
                    value={vcenterForm.password}
                    onChange={(e) => setVcenterForm({ ...vcenterForm, password: e.target.value })}
                    className="bg-slate-950 border-slate-600 text-white"
                    required={!editingVCenter}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="vcenter-datacenter" className="text-slate-300">Datacenter</Label>
                <Input
                  id="vcenter-datacenter"
                  placeholder="Datacenter1"
                  value={vcenterForm.datacenter}
                  onChange={(e) => setVcenterForm({ ...vcenterForm, datacenter: e.target.value })}
                  className="bg-slate-950 border-slate-600 text-white"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vcenter-description" className="text-slate-300">Description</Label>
                <Textarea
                  id="vcenter-description"
                  placeholder="Production VMware environment"
                  value={vcenterForm.description}
                  onChange={(e) => setVcenterForm({ ...vcenterForm, description: e.target.value })}
                  className="bg-slate-950 border-slate-600 text-white"
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowVCenterDialog(false)}
                className="border-slate-600 text-slate-300"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                data-testid="save-vcenter-btn"
              >
                <Save className="w-4 h-4 mr-2" />
                {loading ? "Saving..." : editingVCenter ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Settings;
# VMware to OpenShift Migration Center

A comprehensive web application for managing and automating the migration of virtual machines from VMware vCenter to OpenShift Virtualization.

## 🎯 Features

- **Multi-Environment Support**: Connect to multiple VMware vCenter environments
- **VM Discovery**: Automatic discovery and listing of VMs with detailed information (CPU, Memory, Storage, OS, IP)
- **Batch Migration**: Select and migrate multiple VMs simultaneously
- **Automated Migration Pipeline**: 
  - Pre-migration tasks (via Ansible)
  - Main migration process (via Ansible + OpenShift API)
  - Post-migration validation (via Ansible)
- **Real-time Status Tracking**: Monitor migration progress with detailed logs
- **Background Task Processing**: Non-blocking migration execution
- **Modern UI**: Clean, responsive interface with real-time updates

## 🏗️ Architecture

### Technology Stack
- **Frontend**: React with Shadcn UI components
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Automation**: Ansible playbooks
- **Target Platform**: OpenShift Virtualization

### Component Overview

```
┌─────────────┐      ┌──────────────┐      ┌────────────────┐
│   React     │─────▶│   FastAPI    │─────▶│   MongoDB      │
│  Frontend   │      │   Backend    │      │   Database     │
└─────────────┘      └──────────────┘      └────────────────┘
                            │
                            ├─────────────────────────────────┐
                            ▼                                 ▼
                    ┌──────────────┐              ┌──────────────────┐
                    │   Ansible    │              │   OpenShift      │
                    │   Control    │              │   Virtualization │
                    │   Machine    │              │   API            │
                    └──────────────┘              └──────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- MongoDB running on localhost:27017
- Ansible control machine accessible via SSH
- OpenShift cluster with Virtualization operator installed (for production)

### Installation

1. **Start the application**:
   ```bash
   sudo supervisorctl restart all
   ```

2. **Access the dashboard**:
   Open your browser and navigate to the application URL

3. **Select vCenter environment**:
   Choose from the available environments in the dropdown

4. **Select VMs to migrate**:
   - Check the boxes next to VMs you want to migrate
   - Click "Migrate Selected" button

5. **Monitor migration progress**:
   - View real-time status in the "Recent Migrations" panel
   - Click on any task to see detailed logs and pipeline status

## 🔧 Configuration

### Backend Configuration (`/app/backend/.env`)

```bash
# MongoDB Configuration
MONGO_URL="mongodb://localhost:27017"
DB_NAME="vmware_migration_db"
CORS_ORIGINS="*"

# Ansible Configuration
ANSIBLE_HOST="ansible-control.example.com"
ANSIBLE_USER="ansible"
ANSIBLE_PLAYBOOK_PATH="/opt/ansible/playbooks"

# OpenShift Configuration
OPENSHIFT_API_URL="https://api.openshift.example.com"
OPENSHIFT_TOKEN="your-openshift-token"
```

## 🔌 Integration Guide

### 1. VMware vCenter Integration

The application currently uses mock data for vCenter. To integrate with real vCenter:

#### Install pyVmomi
```bash
cd /app/backend
pip install pyvmomi
pip freeze > requirements.txt
```

#### Update vCenter Functions in `server.py`

Replace the mock functions with real vCenter API calls:

```python
from pyVim.connect import SmartConnect, Disconnect
from pyVmomi import vim
import ssl

def get_vcenter_environments():
    """
    Connect to your vCenter instances and return environment details
    """
    # Example configuration (store in database or config)
    vcenter_configs = [
        {
            'id': 'env-1',
            'name': 'Production vCenter',
            'host': 'vcenter-prod.example.com',
            'user': 'administrator@vsphere.local',
            'password': 'your-password'
        }
    ]
    return vcenter_configs

def get_vcenter_vms(environment_id: str):
    """
    Connect to vCenter and retrieve actual VM list
    """
    # Get environment config
    env = get_environment_config(environment_id)
    
    # Create SSL context
    context = ssl.SSLContext(ssl.PROTOCOL_TLSv1_2)
    context.verify_mode = ssl.CERT_NONE
    
    # Connect to vCenter
    si = SmartConnect(
        host=env['host'],
        user=env['user'],
        pwd=env['password'],
        sslContext=context
    )
    
    try:
        content = si.RetrieveContent()
        container = content.viewManager.CreateContainerView(
            content.rootFolder, [vim.VirtualMachine], True
        )
        
        vms = []
        for vm in container.view:
            # Extract VM information
            vm_data = {
                'id': vm._moId,
                'name': vm.name,
                'status': vm.runtime.powerState,
                'cpu': vm.config.hardware.numCPU,
                'memory_gb': vm.config.hardware.memoryMB / 1024,
                'os': vm.config.guestFullName,
                'storage_gb': sum([disk.capacityInKB for disk in vm.config.hardware.device 
                                 if isinstance(disk, vim.vm.device.VirtualDisk)]) / (1024**2),
                'ip_address': vm.guest.ipAddress if vm.guest else None,
                'environment_id': environment_id
            }
            vms.append(vm_data)
        
        return vms
        
    finally:
        Disconnect(si)
```

### 2. Ansible Playbook Integration

The application is configured to execute Ansible playbooks via SSH to a control machine.

#### Ansible Control Machine Setup

1. **Prepare the Ansible control machine**:
   ```bash
   # On the Ansible control machine
   sudo mkdir -p /opt/ansible/playbooks
   sudo chown ansible:ansible /opt/ansible/playbooks
   ```

2. **Create required playbooks**:

**Pre-Migration Playbook** (`/opt/ansible/playbooks/pre_migration.yml`):
```yaml
---
- name: Pre-migration tasks for VMware to OpenShift
  hosts: localhost
  gather_facts: no
  vars:
    vm_names: []
    
  tasks:
    - name: Log pre-migration start
      debug:
        msg: "Starting pre-migration for VMs: {{ vm_names }}"
    
    - name: Validate VM states in vCenter
      # Add your vCenter validation tasks
      debug:
        msg: "Validating VM {{ item }}"
      loop: "{{ vm_names }}"
    
    - name: Create snapshots
      # Add snapshot creation logic
      debug:
        msg: "Creating snapshot for {{ item }}"
      loop: "{{ vm_names }}"
    
    - name: Run pre-migration checks
      # Add your pre-migration validation
      debug:
        msg: "Running pre-migration checks"
```

**Migration Playbook** (`/opt/ansible/playbooks/migration.yml`):
```yaml
---
- name: Migrate VMs from VMware to OpenShift
  hosts: localhost
  gather_facts: no
  vars:
    vm_names: []
    
  tasks:
    - name: Log migration start
      debug:
        msg: "Starting migration for VMs: {{ vm_names }}"
    
    - name: Export VM from vCenter
      # Add VM export logic (OVA/OVF)
      debug:
        msg: "Exporting VM {{ item }}"
      loop: "{{ vm_names }}"
    
    - name: Convert to OpenShift format
      # Add conversion logic (kubevirt format)
      debug:
        msg: "Converting VM {{ item }} to OpenShift format"
      loop: "{{ vm_names }}"
    
    - name: Import to OpenShift
      # Use oc commands or Kubernetes API
      debug:
        msg: "Importing VM {{ item }} to OpenShift"
      loop: "{{ vm_names }}"
```

**Post-Migration Playbook** (`/opt/ansible/playbooks/post_migration.yml`):
```yaml
---
- name: Post-migration validation and cleanup
  hosts: localhost
  gather_facts: no
  vars:
    vm_names: []
    
  tasks:
    - name: Log post-migration start
      debug:
        msg: "Starting post-migration for VMs: {{ vm_names }}"
    
    - name: Verify VM status in OpenShift
      # Check VM is running in OpenShift
      debug:
        msg: "Verifying VM {{ item }} in OpenShift"
      loop: "{{ vm_names }}"
    
    - name: Run connectivity tests
      # Test network connectivity
      debug:
        msg: "Testing connectivity for {{ item }}"
      loop: "{{ vm_names }}"
    
    - name: Cleanup temporary files
      # Remove temporary migration files
      debug:
        msg: "Cleaning up migration artifacts"
```

3. **Create inventory file** (`/opt/ansible/playbooks/inventory`):
```ini
[local]
localhost ansible_connection=local

[vcenter_hosts]
# Add your vCenter hosts here

[openshift_nodes]
# Add your OpenShift nodes here
```

4. **Configure SSH access**:
   ```bash
   # On your application server, generate SSH key if needed
   ssh-keygen -t rsa -b 4096
   
   # Copy public key to Ansible control machine
   ssh-copy-id ansible@ansible-control.example.com
   ```

5. **Update backend .env**:
   ```bash
   ANSIBLE_HOST="your-ansible-control.example.com"
   ANSIBLE_USER="ansible"
   ANSIBLE_PLAYBOOK_PATH="/opt/ansible/playbooks"
   ```

#### Alternative: Local Ansible Execution

If you want to run Ansible locally instead of via SSH, modify the `execute_playbook` method in `server.py`:

```python
async def execute_playbook(self, playbook_name: str, extra_vars: Dict[str, Any]) -> Dict[str, Any]:
    try:
        extra_vars_json = json.dumps(extra_vars)
        
        # Local execution
        command = [
            'ansible-playbook',
            f'{self.playbook_path}/{playbook_name}',
            '--extra-vars', extra_vars_json,
            '--inventory', f'{self.playbook_path}/inventory',
            '-v'
        ]
        
        process = await asyncio.create_subprocess_exec(
            *command,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        
        stdout, stderr = await process.communicate()
        
        # Process results...
```

### 3. OpenShift Virtualization Integration

The application has OpenShift API integration code that is currently mocked. To use real OpenShift:

#### Install Kubernetes Client
```bash
cd /app/backend
pip install kubernetes openshift
pip freeze > requirements.txt
```

#### Update OpenShift Client in `server.py`

Replace the mocked methods with real OpenShift API calls:

```python
from kubernetes import client as k8s_client, config
from openshift.dynamic import DynamicClient

class OpenShiftClient:
    def __init__(self):
        self.api_url = os.environ.get('OPENSHIFT_API_URL')
        self.token = os.environ.get('OPENSHIFT_TOKEN')
        self.namespace = os.environ.get('OPENSHIFT_NAMESPACE', 'default')
        
        # Configure Kubernetes client
        configuration = k8s_client.Configuration()
        configuration.host = self.api_url
        configuration.api_key['authorization'] = f'Bearer {self.token}'
        configuration.verify_ssl = False  # Use True in production with proper certs
        
        self.k8s_client = k8s_client.ApiClient(configuration)
        self.dynamic_client = DynamicClient(self.k8s_client)
    
    async def create_vm(self, vm_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a VM in OpenShift Virtualization
        """
        try:
            # Define VirtualMachine resource
            vm_resource = self.dynamic_client.resources.get(
                api_version='kubevirt.io/v1',
                kind='VirtualMachine'
            )
            
            # Create VM manifest
            vm_manifest = {
                'apiVersion': 'kubevirt.io/v1',
                'kind': 'VirtualMachine',
                'metadata': {
                    'name': vm_data['name'],
                    'namespace': self.namespace
                },
                'spec': {
                    'running': True,
                    'template': {
                        'metadata': {
                            'labels': {
                                'kubevirt.io/domain': vm_data['name']
                            }
                        },
                        'spec': {
                            'domain': {
                                'cpu': {
                                    'cores': vm_data['cpu']
                                },
                                'resources': {
                                    'requests': {
                                        'memory': f"{vm_data['memory_gb']}Gi"
                                    }
                                },
                                'devices': {
                                    'disks': [
                                        {
                                            'name': 'rootdisk',
                                            'disk': {
                                                'bus': 'virtio'
                                            }
                                        }
                                    ]
                                }
                            },
                            'volumes': [
                                {
                                    'name': 'rootdisk',
                                    'persistentVolumeClaim': {
                                        'claimName': f"{vm_data['name']}-disk"
                                    }
                                }
                            ]
                        }
                    }
                }
            }
            
            # Create the VM
            result = vm_resource.create(
                body=vm_manifest,
                namespace=self.namespace
            )
            
            logger.info(f"VM {vm_data['name']} created in OpenShift")
            
            return {
                'success': True,
                'vm_name': vm_data['name'],
                'openshift_vm_id': result.metadata.uid,
                'status': 'Created'
            }
            
        except Exception as e:
            logger.error(f"Error creating VM in OpenShift: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    async def get_vm_status(self, vm_name: str) -> Dict[str, Any]:
        """
        Get VM status from OpenShift
        """
        try:
            vm_resource = self.dynamic_client.resources.get(
                api_version='kubevirt.io/v1',
                kind='VirtualMachine'
            )
            
            vm = vm_resource.get(name=vm_name, namespace=self.namespace)
            
            return {
                'success': True,
                'vm_name': vm_name,
                'status': vm.status.printableStatus if vm.status else 'Unknown',
                'phase': vm.status.phase if vm.status else 'Unknown'
            }
            
        except Exception as e:
            logger.error(f"Error getting VM status: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
```

#### Get OpenShift Token

```bash
# Login to OpenShift
oc login https://api.openshift.example.com

# Get token
oc whoami -t
```

#### Update backend .env
```bash
OPENSHIFT_API_URL="https://api.openshift.example.com:6443"
OPENSHIFT_TOKEN="your-token-here"
OPENSHIFT_NAMESPACE="default"
```

## 📊 Data Flow

1. **VM Discovery**:
   - User selects vCenter environment
   - Backend queries vCenter API (or uses mock data)
   - VMs displayed in dashboard table

2. **Migration Trigger**:
   - User selects VMs and clicks "Migrate"
   - Backend creates migration task in MongoDB
   - Background task starts execution

3. **Migration Pipeline**:
   ```
   Pre-Migration (Ansible)
        ↓
   Migration (Ansible + OpenShift API)
        ↓
   Post-Migration (Ansible)
        ↓
   Completed
   ```

4. **Status Updates**:
   - Frontend polls backend every 3 seconds
   - Backend fetches task status from MongoDB
   - Real-time updates displayed in UI

## 🔒 Security Considerations

### Production Deployment

1. **Secure credentials storage**:
   - Use environment variables or secrets management (HashiCorp Vault, AWS Secrets Manager)
   - Never commit credentials to version control

2. **API authentication**:
   - Implement JWT-based authentication for the API
   - Add role-based access control (RBAC)

3. **SSL/TLS**:
   - Enable SSL verification for vCenter connections
   - Use proper certificates for OpenShift API

4. **Network security**:
   - Ensure Ansible control machine is on a secure network
   - Use SSH key-based authentication (no passwords)
   - Implement firewall rules

## 🧪 Testing

### Test Backend API

```bash
# Get environments
curl https://your-app-url.com/api/environments

# Get VMs
curl "https://your-app-url.com/api/vms?environment_id=env-1"

# Start migration
curl -X POST https://your-app-url.com/api/migrate \\
  -H "Content-Type: application/json" \\
  -d '{
    "vm_ids": ["vm-1", "vm-2"],
    "environment_id": "env-1"
  }'

# Check migration status
curl https://your-app-url.com/api/migration-status/{task_id}
```

### Test Ansible Playbooks

```bash
# Test pre-migration playbook
ansible-playbook /opt/ansible/playbooks/pre_migration.yml \\
  --extra-vars '{"vm_names": ["test-vm-01"]}'

# Test with verbose output
ansible-playbook /opt/ansible/playbooks/migration.yml \\
  --extra-vars '{"vm_names": ["test-vm-01"]}' -vvv
```

## 🐛 Troubleshooting

### Migration Task Stuck

Check backend logs:
```bash
tail -f /var/log/supervisor/backend.out.log
```

### Ansible Connection Issues

Test SSH connection:
```bash
ssh ansible@ansible-control.example.com "ansible --version"
```

### OpenShift API Errors

Verify token and connectivity:
```bash
curl -k -H "Authorization: Bearer YOUR_TOKEN" \\
  https://api.openshift.example.com:6443/apis/kubevirt.io/v1
```

### Database Issues

Check MongoDB connection:
```bash
mongo mongodb://localhost:27017/vmware_migration_db
```

## 📚 Additional Resources

- [VMware vSphere API Documentation](https://developer.vmware.com/apis/vsphere-automation/latest/)
- [pyVmomi Documentation](https://github.com/vmware/pyvmomi)
- [Ansible Documentation](https://docs.ansible.com/)
- [OpenShift Virtualization Documentation](https://docs.openshift.com/container-platform/latest/virt/about-virt.html)
- [KubeVirt Documentation](https://kubevirt.io/user-guide/)

## 🎯 Next Steps

1. Replace mock vCenter data with real API integration
2. Implement actual Ansible playbooks for your migration workflow
3. Configure OpenShift API integration
4. Add authentication and authorization
5. Implement comprehensive error handling
6. Add migration validation and rollback capabilities
7. Set up monitoring and alerting

## 📄 License

This application is provided as-is for migration automation purposes.

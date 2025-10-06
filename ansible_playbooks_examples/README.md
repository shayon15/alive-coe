# Ansible Playbooks for VMware to OpenShift Migration

This directory contains example Ansible playbooks for automating VM migration from VMware vCenter to OpenShift Virtualization.

## Playbooks

### 1. pre_migration.yml
Handles pre-migration validation and preparation:
- VM state validation in vCenter
- Snapshot creation
- Resource requirement checks
- Configuration backup

### 2. migration.yml
Handles the main migration process:
- VM export from vCenter (OVA format)
- Conversion to KubeVirt format
- PVC creation in OpenShift
- Disk upload to OpenShift
- VirtualMachine resource creation

### 3. post_migration.yml
Handles post-migration validation:
- Start VMs in OpenShift
- Network connectivity testing
- Application health checks
- Resource validation
- Cleanup tasks

## Setup Instructions

1. **Copy playbooks to your Ansible control machine**:
   ```bash
   scp -r /app/ansible_playbooks_examples/* ansible@ansible-control:/opt/ansible/playbooks/
   ```

2. **Install required Ansible collections**:
   ```bash
   ansible-galaxy collection install community.vmware
   ansible-galaxy collection install kubernetes.core
   ansible-galaxy collection install redhat.openshift_virtualization
   ```

3. **Set up environment variables**:
   Create a file `/opt/ansible/playbooks/.env` or export variables:
   ```bash
   export VCENTER_HOST="vcenter-prod.example.com"
   export VCENTER_USER="administrator@vsphere.local"
   export VCENTER_PASSWORD="your-password"
   export OPENSHIFT_API_URL="https://api.openshift.example.com:6443"
   export OPENSHIFT_TOKEN="your-token"
   export OPENSHIFT_NAMESPACE="default"
   ```

4. **Test playbooks**:
   ```bash
   ansible-playbook pre_migration.yml --extra-vars '{"vm_names": ["test-vm-01"]}' --check
   ```

## Required Tools

### On Ansible Control Machine
- Ansible 2.9+
- Python 3.6+
- PyVmomi (for vCenter integration)
- Kubernetes Python client
- oc CLI (OpenShift client)
- virtctl (KubeVirt client)
- ovftool (VMware OVF Tool) - optional but recommended
- virt-v2v - for VM conversion

### Installation Commands
```bash
# Install Ansible
sudo yum install ansible  # or apt-get install ansible

# Install Python dependencies
pip3 install pyvmomi kubernetes openshift

# Install OpenShift CLI
curl -L https://mirror.openshift.com/pub/openshift-v4/clients/ocp/stable/openshift-client-linux.tar.gz | tar xvz
sudo mv oc kubectl /usr/local/bin/

# Install virtctl
VERSION=$(oc version | grep Server | sed 's/.*: //')
curl -L https://github.com/kubevirt/kubevirt/releases/download/${VERSION}/virtctl-${VERSION}-linux-amd64 -o virtctl
chmod +x virtctl
sudo mv virtctl /usr/local/bin/
```

## Customization

These playbooks are templates. Uncomment and modify the commented sections based on your:
- vCenter configuration
- OpenShift setup
- Network topology
- Storage requirements
- Application-specific needs

## Testing

Always test with non-critical VMs first:
1. Select a test VM
2. Run pre-migration playbook
3. Validate snapshot creation
4. Run migration playbook
5. Verify VM in OpenShift
6. Run post-migration playbook
7. Validate all services

## Support

For issues or questions about these playbooks, refer to:
- [Ansible VMware Documentation](https://docs.ansible.com/ansible/latest/collections/community/vmware/)
- [KubeVirt Documentation](https://kubevirt.io/)
- [OpenShift Virtualization Documentation](https://docs.openshift.com/container-platform/latest/virt/about-virt.html)

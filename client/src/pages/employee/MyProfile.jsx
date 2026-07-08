import React, { useState, useEffect } from 'react';
import { useAuth, api } from '../../context/AuthContext';
import { resizeImage } from '../../utils/imageResize';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { Camera, Mail, Phone, MapPin, Building, Briefcase, Calendar, IndianRupee, ShieldCheck, Loader2 } from 'lucide-react';

export const MyProfile = () => {
  const { user, setUser } = useAuth();
  
  const empProfile = user?.employeeProfile || {};
  const initials = empProfile.firstName ? `${empProfile.firstName[0]}${empProfile.lastName[0]}` : 'HR';

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    photo: '',
  });

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user?.employeeProfile) {
      setFormData({
        firstName: empProfile.firstName || '',
        lastName: empProfile.lastName || '',
        phone: empProfile.phone || '',
        address: empProfile.address || '',
        photo: empProfile.photo || '',
      });
    }
  }, [user]);

  // Handle Profile Picture Resize & Upload
  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const resizedBase64 = await resizeImage(file, 200, 200);
      setFormData((prev) => ({ ...prev, photo: resizedBase64 }));
      setSuccessMsg('Photo updated locally! Save changes to finalize.');
      setErrorMsg('');
    } catch (err) {
      console.error('Image upload failure:', err);
      setErrorMsg('Failed to process image file. Use another image format.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const payload = {
        phone: formData.phone.trim(),
        address: formData.address.trim(),
        photo: formData.photo,
      };

      const res = await api.patch(`/api/employees/${empProfile._id}`, payload);
      
      // Update global user context so headers/avatars update immediately
      setUser((prev) => ({
        ...prev,
        employeeProfile: res.data.employee,
      }));

      setSuccessMsg('Profile updated successfully!');
    } catch (err) {
      console.error('Error updating profile:', err);
      setErrorMsg(err.response?.data?.message || 'Error updating profile details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Panel */}
      <div>
        <h1 className="text-2xl font-black font-display tracking-tight text-foreground">My Profile</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Manage your contact information, profile picture, and view corporate details.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left Side: Avatar Card */}
        <Card className="md:col-span-1 border border-border/50 flex flex-col items-center justify-center p-6 text-center">
          <CardContent className="pt-6 space-y-4 flex flex-col items-center">
            <div className="relative group">
              <Avatar className="h-28 w-28 border-4 border-primary/10">
                {formData.photo ? <AvatarImage src={formData.photo} alt={formData.firstName} /> : null}
                <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
              </Avatar>
              <label className="absolute inset-0 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="h-6 w-6 text-white" />
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
            </div>
            
            <div>
              <h2 className="text-xl font-bold font-display text-foreground">
                {formData.firstName} {formData.lastName}
              </h2>
              <span className="text-[10px] bg-primary/15 text-primary px-3 py-1 rounded-full font-mono font-semibold uppercase tracking-wider inline-block mt-1.5">
                {user?.role}
              </span>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Hover avatar and click the camera icon to upload a picture.
            </p>
          </CardContent>
        </Card>

        {/* Right Side: Details Forms */}
        <Card className="md:col-span-2 border border-border/50">
          <form onSubmit={handleSubmit}>
            <CardHeader>
              <CardTitle>Profile Details</CardTitle>
              <CardDescription>Update your contact info or review company-assigned attributes.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              
              {successMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-md text-xs font-semibold">
                  {successMsg}
                </div>
              )}
              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-100 text-rose-800 rounded-md text-xs font-semibold">
                  {errorMsg}
                </div>
              )}

              {/* Editable Fields Grid */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b pb-1.5">Editable Fields</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>First Name</Label>
                    <Input value={formData.firstName} disabled className="bg-muted/40 cursor-not-allowed" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Last Name</Label>
                    <Input value={formData.lastName} disabled className="bg-muted/40 cursor-not-allowed" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="address">Home Address</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="address"
                      value={formData.address}
                      onChange={(e) => setFormData((p) => ({ ...p, address: e.target.value }))}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Company Assignments (Read-only) */}
              <div className="space-y-4 pt-2">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b pb-1.5">Company Assignment Record</h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="flex items-center gap-3 border p-3 rounded-md bg-muted/20">
                    <Building className="h-5 w-5 text-primary shrink-0" />
                    <div>
                      <p className="text-muted-foreground font-semibold">Department</p>
                      <p className="font-bold text-foreground mt-0.5">{empProfile.department?.name || 'Unassigned'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 border p-3 rounded-md bg-muted/20">
                    <Briefcase className="h-5 w-5 text-primary shrink-0" />
                    <div>
                      <p className="text-muted-foreground font-semibold">Designation Position</p>
                      <p className="font-bold text-foreground mt-0.5">{empProfile.position?.title || 'Unassigned'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 border p-3 rounded-md bg-muted/20">
                    <Calendar className="h-5 w-5 text-primary shrink-0" />
                    <div>
                      <p className="text-muted-foreground font-semibold">Joining Date</p>
                      <p className="font-bold text-foreground mt-0.5">
                        {empProfile.joiningDate ? new Date(empProfile.joiningDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 border p-3 rounded-md bg-muted/20">
                    <IndianRupee className="h-5 w-5 text-primary shrink-0" />
                    <div>
                      <p className="text-muted-foreground font-semibold">Basic Monthly Salary</p>
                      <p className="font-extrabold text-foreground mt-0.5">
                        {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(empProfile.salary || 0)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex justify-end border-t p-6 gap-3">
              <Button type="submit" disabled={loading} className="bg-primary hover:bg-primary/95 text-white font-display">
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <ShieldCheck className="h-4 w-4 mr-1.5" />}
                Save Profile Changes
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default MyProfile;

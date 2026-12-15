import { router } from 'expo-router';
import React, { useState } from 'react';
import { FormScreen } from '../../components/layout';
import { Button, Input, Text } from '../../components/ui';
import { useHotel } from '../../context/HotelContext';
import { STAFF } from '../../data/hotelData';
import { colors } from '../../theme';

export default function StaffLogin() {
  const { setStaff } = useHotel();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    const found = STAFF.find((s) => s.staffPass.toUpperCase() === code.trim().toUpperCase());
    if (!found) return setError('Invalid staff code. Please try again.');
    setStaff(found);
    router.replace('/hotel/staff');
  };
  return (
    <FormScreen icon="id-card-outline" title="Start your shift" subtitle="Enter the staff pass issued with your badge." footer={<Button title="Start duty" onPress={submit} />}>
      <Input label="Staff pass" value={code} onChangeText={(t) => { setCode(t); setError(''); }} placeholder="STAFF-XX00" autoCapitalize="characters" autoCorrect={false} onSubmitEditing={submit} />
      {error ? <Text variant="small" color={colors.red}>{error}</Text> : null}
    </FormScreen>
  );
}

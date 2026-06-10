export const getAreaLabel = (slot) => {
  if (slot.parking_area_name) return slot.parking_area_name;
  if (slot.floor === 1) return 'Rajawada Parking';
  return `Floor ${slot.floor}`;
};

import type { OrderStatus } from '@sudu/shared';

export interface SeedOrder {
  productName: string;
  quantity: number;
  status: OrderStatus;
  /** Relative to the day the seed runs, so the demo always has overdue and upcoming work. */
  dueInDays: number;
}

/**
 * Demo data for a mid-sized machining and assembly plant: a realistic mix of statuses, six
 * overdue open orders, quantities from 5 to 5,000 and due dates from 10 days ago to 90 ahead.
 */
export const SEED_ORDERS: readonly SeedOrder[] = [
  { productName: 'Hydraulic Gear Pump HP-200', quantity: 750, status: 'In Progress', dueInDays: 1 },
  { productName: 'Stainless Steel Flange DN50', quantity: 1200, status: 'Pending', dueInDays: -3 },
  { productName: 'Servo Motor Housing', quantity: 140, status: 'In Progress', dueInDays: -1 },
  { productName: 'Aluminium Heat Sink AH-45', quantity: 2500, status: 'Pending', dueInDays: 4 },
  { productName: 'CNC Spindle Bearing 7014', quantity: 60, status: 'Pending', dueInDays: 9 },
  {
    productName: 'Conveyor Belt Segment 1200 mm',
    quantity: 300,
    status: 'Completed',
    dueInDays: -6,
  },
  {
    productName: 'Pneumatic Cylinder PC-63x200',
    quantity: 85,
    status: 'In Progress',
    dueInDays: 2,
  },
  { productName: 'Brass Ball Valve 3/4"', quantity: 900, status: 'Pending', dueInDays: 14 },
  { productName: 'Carbon Steel Shaft Ø40 mm', quantity: 45, status: 'Pending', dueInDays: -7 },
  { productName: 'Gearbox Assembly GB-3', quantity: 12, status: 'In Progress', dueInDays: 21 },
  { productName: 'Copper Busbar 40x5', quantity: 1800, status: 'Completed', dueInDays: -2 },
  {
    productName: 'Injection-Moulded Enclosure IP67',
    quantity: 5000,
    status: 'Pending',
    dueInDays: 30,
  },
  { productName: 'Titanium Fastener Kit M8', quantity: 3500, status: 'In Progress', dueInDays: 6 },
  { productName: 'Cast Iron Pump Impeller', quantity: 220, status: 'Pending', dueInDays: -10 },
  { productName: 'Linear Guide Rail 1500 mm', quantity: 75, status: 'Completed', dueInDays: -4 },
  { productName: 'PCB Control Board Rev C', quantity: 640, status: 'In Progress', dueInDays: 11 },
  { productName: 'Rubber O-Ring Seal Kit', quantity: 4200, status: 'Pending', dueInDays: 45 },
  { productName: 'Welded Steel Frame WF-12', quantity: 18, status: 'In Progress', dueInDays: -2 },
  {
    productName: 'Hydraulic Hose Assembly 1/2"',
    quantity: 520,
    status: 'Completed',
    dueInDays: -8,
  },
  { productName: 'Timing Pulley HTD-5M', quantity: 410, status: 'Pending', dueInDays: 3 },
  {
    productName: 'Laser-Cut Mounting Bracket',
    quantity: 1500,
    status: 'In Progress',
    dueInDays: 0,
  },
  { productName: 'Precision Ground Bushing', quantity: 260, status: 'Pending', dueInDays: 60 },
  { productName: 'Electric Motor 7.5 kW', quantity: 25, status: 'Pending', dueInDays: 18 },
  { productName: 'Powder-Coated Control Cabinet', quantity: 8, status: 'Completed', dueInDays: -9 },
  {
    productName: 'Thermoplastic Gear Wheel Z32',
    quantity: 2200,
    status: 'In Progress',
    dueInDays: 25,
  },
  { productName: 'Stainless Steel Mesh Filter', quantity: 330, status: 'Pending', dueInDays: -5 },
  { productName: 'Machined Valve Body VB-80', quantity: 95, status: 'In Progress', dueInDays: 7 },
  { productName: 'Coolant Pump Assembly', quantity: 40, status: 'Completed', dueInDays: 5 },
  { productName: 'Bearing Housing UCP-208', quantity: 680, status: 'Pending', dueInDays: 12 },
  { productName: 'Sheet Metal Panel 2 mm', quantity: 2800, status: 'Completed', dueInDays: -1 },
  { productName: 'Drive Chain Sprocket 40B', quantity: 150, status: 'In Progress', dueInDays: 35 },
  {
    productName: 'Aluminium Extrusion Profile 40x40',
    quantity: 1000,
    status: 'Pending',
    dueInDays: 90,
  },
  { productName: 'Torque Sensor TS-500', quantity: 30, status: 'Pending', dueInDays: 2 },
  { productName: 'Forged Crankshaft CK-4', quantity: 16, status: 'In Progress', dueInDays: 50 },
  { productName: 'Gasket Set GS-110', quantity: 4800, status: 'Completed', dueInDays: -3 },
  { productName: 'Hydraulic Manifold Block', quantity: 55, status: 'Pending', dueInDays: 28 },
  {
    productName: 'Ceramic Insulator Bushing',
    quantity: 1250,
    status: 'In Progress',
    dueInDays: 15,
  },
  { productName: 'Ball Screw Assembly 2510', quantity: 70, status: 'Completed', dueInDays: 10 },
  { productName: 'Steel Coil Spring CS-22', quantity: 3000, status: 'Pending', dueInDays: 75 },
  { productName: 'Industrial Fan Blade 600 mm', quantity: 5, status: 'In Progress', dueInDays: 40 },
];

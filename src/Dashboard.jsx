import React, { useState, useMemo } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Users, DollarSign, Percent, MapPin, Clock, AlertTriangle } from 'lucide-react';

// Generate realistic data for 6 cities over 12 months
const generateData = () => {
  const cities = ['New York', 'San Francisco', 'Austin', 'Boston', 'Seattle', 'Los Angeles'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  const cityData = cities.map((city, idx) => {
    const baseRevenue = 150000 + idx * 20000;
    const baseOccupancy = 75 + idx * 3;
    const baseMembers = 800 + idx * 150;
    
    return months.map((month, mIdx) => {
      const trend = Math.sin(mIdx / 2) * 10;
      const seasonality = mIdx < 3 || mIdx > 9 ? -5 : 5;
      
      return {
        month,
        city,
        revenue: Math.round(baseRevenue * (1 + (trend + seasonality) / 100)),
        occupancy: Math.min(98, Math.max(60, baseOccupancy + trend + seasonality + Math.random() * 5)),
        members: Math.round(baseMembers * (1 + (trend + seasonality) / 100)),
        churn: Math.max(2, Math.min(12, 6 + Math.random() * 4 - trend / 5)),
        totalSeats: 1200 + idx * 100,
        utilizationByHour: Array.from({ length: 24 }, (_, h) => ({
          hour: h,
          utilization: h >= 8 && h <= 18 ? 60 + Math.random() * 30 : 10 + Math.random() * 20
        }))
      };
    });
  });
  
  return cityData.flat();
};

const membershipTypes = [
  { name: 'Hot Desk', value: 35, color: '#3b82f6' },
  { name: 'Dedicated Desk', value: 28, color: '#8b5cf6' },
  { name: 'Private Office', value: 22, color: '#ec4899' },
  { name: 'Enterprise', value: 15, color: '#f59e0b' }
];

const Dashboard = () => {
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const [timeRange, setTimeRange] = useState('12');
  
  const allData = useMemo(() => generateData(), []);
  const cities = ['All Cities', ...new Set(allData.map(d => d.city))];
  
  const filteredData = useMemo(() => {
    let data = selectedCity === 'All Cities' 
      ? allData 
      : allData.filter(d => d.city === selectedCity);
    
    const rangeMonths = parseInt(timeRange);
    return data.slice(-rangeMonths);
  }, [selectedCity, timeRange, allData]);
  
  // Calculate KPIs
  const kpis = useMemo(() => {
    if (filteredData.length === 0) return {};
    
    const totalRevenue = filteredData.reduce((sum, d) => sum + d.revenue, 0);
    const avgOccupancy = filteredData.reduce((sum, d) => sum + d.occupancy, 0) / filteredData.length;
    const totalMembers = filteredData[filteredData.length - 1]?.members || 0;
    const avgChurn = filteredData.reduce((sum, d) => sum + d.churn, 0) / filteredData.length;
    const avgSeats = filteredData.reduce((sum, d) => sum + d.totalSeats, 0) / filteredData.length;
    const revenuePerSeat = totalRevenue / avgSeats / filteredData.length * 12;
    
    // Previous period comparison
    const prevPeriodData = selectedCity === 'All Cities'
      ? allData.slice(-parseInt(timeRange) * 2, -parseInt(timeRange))
      : allData.filter(d => d.city === selectedCity).slice(-parseInt(timeRange) * 2, -parseInt(timeRange));
    
    const prevRevenue = prevPeriodData.reduce((sum, d) => sum + d.revenue, 0);
    const prevOccupancy = prevPeriodData.reduce((sum, d) => sum + d.occupancy, 0) / (prevPeriodData.length || 1);
    
    return {
      totalRevenue,
      avgOccupancy: avgOccupancy.toFixed(1),
      totalMembers,
      avgChurn: avgChurn.toFixed(1),
      revenuePerSeat: revenuePerSeat.toFixed(0),
      revenueGrowth: ((totalRevenue - prevRevenue) / prevRevenue * 100).toFixed(1),
      occupancyChange: (avgOccupancy - prevOccupancy).toFixed(1)
    };
  }, [filteredData, selectedCity, timeRange, allData]);
  
  // Aggregate monthly data
  const monthlyData = useMemo(() => {
    const grouped = {};
    filteredData.forEach(d => {
      if (!grouped[d.month]) {
        grouped[d.month] = { month: d.month, revenue: 0, occupancy: 0, members: 0, count: 0 };
      }
      grouped[d.month].revenue += d.revenue;
      grouped[d.month].occupancy += d.occupancy;
      grouped[d.month].members += d.members;
      grouped[d.month].count += 1;
    });
    
    return Object.values(grouped).map(d => ({
      month: d.month,
      revenue: d.revenue,
      occupancy: (d.occupancy / d.count).toFixed(1),
      members: Math.round(d.members / d.count)
    }));
  }, [filteredData]);
  
  // City performance comparison
  const cityComparison = useMemo(() => {
    const grouped = {};
    const recentData = allData.slice(-12);
    
    recentData.forEach(d => {
      if (!grouped[d.city]) {
        grouped[d.city] = { city: d.city, revenue: 0, occupancy: 0, count: 0 };
      }
      grouped[d.city].revenue += d.revenue;
      grouped[d.city].occupancy += d.occupancy;
      grouped[d.city].count += 1;
    });
    
    return Object.values(grouped).map(d => ({
      city: d.city,
      revenue: d.revenue,
      occupancy: (d.occupancy / d.count).toFixed(1)
    })).sort((a, b) => b.revenue - a.revenue);
  }, [allData]);
  
  // Peak hours analysis
  const peakHours = useMemo(() => {
    if (filteredData.length === 0) return [];
    
    const hourlyData = Array.from({ length: 24 }, (_, h) => ({
      hour: h < 10 ? `0${h}:00` : `${h}:00`,
      utilization: 0,
      count: 0
    }));
    
    filteredData.forEach(d => {
      d.utilizationByHour.forEach((h, idx) => {
        hourlyData[idx].utilization += h.utilization;
        hourlyData[idx].count += 1;
      });
    });
    
    return hourlyData.map(d => ({
      hour: d.hour,
      utilization: (d.utilization / d.count).toFixed(1)
    }));
  }, [filteredData]);
  
  const KPICard = ({ title, value, change, icon: Icon, format = 'number' }) => {
    const isPositive = parseFloat(change) >= 0;
    const displayValue = format === 'currency' 
      ? `$${(value / 1000000).toFixed(2)}M`
      : format === 'percent'
      ? `${value}%`
      : value.toLocaleString();
    
    return (
      <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-gray-600 text-sm font-medium">{title}</span>
          <Icon className="text-gray-400" size={20} />
        </div>
        <div className="flex items-end justify-between">
          <div>
            <div className="text-3xl font-bold text-gray-900">{displayValue}</div>
            {change && (
              <div className={`flex items-center mt-2 text-sm ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                {isPositive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                <span className="ml-1">{Math.abs(change)}% vs prev period</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };
  
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Co-Working Space Analytics</h1>
          <p className="text-gray-600">Executive Dashboard - Real-time Performance Insights</p>
        </div>
        
        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6 border border-gray-200">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
              <select 
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {cities.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-2">Time Range</label>
              <select 
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="3">Last 3 Months</option>
                <option value="6">Last 6 Months</option>
                <option value="12">Last 12 Months</option>
              </select>
            </div>
          </div>
        </div>
        
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-6">
          <KPICard 
            title="Total Revenue" 
            value={kpis.totalRevenue} 
            change={kpis.revenueGrowth}
            icon={DollarSign}
            format="currency"
          />
          <KPICard 
            title="Avg Occupancy" 
            value={kpis.avgOccupancy} 
            change={kpis.occupancyChange}
            icon={Percent}
            format="percent"
          />
          <KPICard 
            title="Active Members" 
            value={kpis.totalMembers} 
            icon={Users}
          />
          <KPICard 
            title="Churn Rate" 
            value={kpis.avgChurn} 
            icon={TrendingDown}
            format="percent"
          />
          <KPICard 
            title="Revenue/Seat/Year" 
            value={`$${kpis.revenuePerSeat}`} 
            icon={DollarSign}
          />
        </div>
        
        {/* Revenue Trend */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Revenue & Occupancy Trends</h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis yAxisId="left" stroke="#6b7280" />
              <YAxis yAxisId="right" orientation="right" stroke="#6b7280" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                formatter={(value, name) => {
                  if (name === 'revenue') return [`$${(value / 1000).toFixed(0)}K`, 'Revenue'];
                  if (name === 'occupancy') return [`${value}%`, 'Occupancy'];
                  return [value, name];
                }}
              />
              <Legend />
              <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#3b82f6" fill="#93c5fd" name="revenue" />
              <Area yAxisId="right" type="monotone" dataKey="occupancy" stroke="#8b5cf6" fill="#c4b5fd" name="occupancy" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* City Performance */}
          <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">City Performance Comparison</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={cityComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="city" stroke="#6b7280" angle={-45} textAnchor="end" height={80} />
                <YAxis stroke="#6b7280" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                  formatter={(value, name) => {
                    if (name === 'revenue') return [`$${(value / 1000).toFixed(0)}K`, 'Revenue'];
                    if (name === 'occupancy') return [`${value}%`, 'Occupancy'];
                    return [value, name];
                  }}
                />
                <Legend />
                <Bar dataKey="revenue" fill="#3b82f6" name="revenue" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          
          {/* Membership Distribution */}
          <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Membership Distribution</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={membershipTypes}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {membershipTypes.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* Peak Hours Analysis */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Peak Usage Patterns (Hourly Utilization)</h2>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={peakHours}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="hour" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                formatter={(value) => [`${parseFloat(value).toFixed(1)}%`, 'Utilization']}
              />
              <Line type="monotone" dataKey="utilization" stroke="#ec4899" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        
        {/* Insights & Alerts */}
        <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <AlertTriangle className="mr-2 text-orange-500" size={24} />
            Key Insights & Recommendations
          </h2>
          <div className="space-y-3">
            <div className="p-4 bg-blue-50 rounded-lg border-l-4 border-blue-500">
              <p className="font-semibold text-blue-900">Peak Hours: 9 AM - 6 PM</p>
              <p className="text-blue-700 text-sm mt-1">Consider dynamic pricing during peak hours to maximize revenue per seat.</p>
            </div>
            {cityComparison[0] && (
              <div className="p-4 bg-green-50 rounded-lg border-l-4 border-green-500">
                <p className="font-semibold text-green-900">Top Performer: {cityComparison[0].city}</p>
                <p className="text-green-700 text-sm mt-1">Revenue of ${(cityComparison[0].revenue / 1000).toFixed(0)}K with {cityComparison[0].occupancy}% occupancy. Replicate best practices across other locations.</p>
              </div>
            )}
            {parseFloat(kpis.avgChurn) > 8 && (
              <div className="p-4 bg-red-50 rounded-lg border-l-4 border-red-500">
                <p className="font-semibold text-red-900">High Churn Alert: {kpis.avgChurn}%</p>
                <p className="text-red-700 text-sm mt-1">Implement member retention programs and conduct exit interviews to identify pain points.</p>
              </div>
            )}
            <div className="p-4 bg-purple-50 rounded-lg border-l-4 border-purple-500">
              <p className="font-semibold text-purple-900">Membership Mix Optimization</p>
              <p className="text-purple-700 text-sm mt-1">Private offices and enterprise plans generate 60% higher revenue per seat. Focus on upselling strategies.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

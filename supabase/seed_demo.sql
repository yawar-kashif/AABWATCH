-- Optional DEMO records for CodeStorm Karachi Hack Day 2026 demonstrations.
-- All records are explicitly flagged with is_demo = TRUE so the UI labels them as sample data.

INSERT INTO public.incidents (
  title, description, category, severity, status,
  latitude, longitude, address, area,
  ai_detected_category, ai_severity, ai_summary, ai_suggested_action, ai_confidence,
  priority_score, assigned_to, is_demo
)
VALUES
  (
    'DEMO: Main Feeder Pipeline Rupture near Hasan Square',
    'Large steady flow of treated water escaping a fractured roadside valve near the flyover service lane, causing slippery asphalt and reduced pressure in adjacent blocks.',
    'Water Leakage', 'Critical', 'In Progress',
    24.9012, 67.0734, 'Main University Road, near Hasan Square Flyover', 'Gulshan-e-Iqbal',
    'Water Leakage', 'Critical',
    'Significant pressurized leak creating road hazard and municipal water loss.',
    'Dispatch pipeline isolation team, place warning cones, and verify valve shutoff.',
    0.92, 89, 'Zone East Field Unit', TRUE
  ),
  (
    'DEMO: Rainwater Ponding at Shahrah-e-Faisal Underpass',
    'Standing stormwater across two westbound lanes following heavy coastal showers, slowing commuter buses and motorcycles along the service track.',
    'Urban Flooding', 'High', 'Verified',
    24.8626, 67.0685, 'Shahrah-e-Faisal Nursery Corridor', 'PECHS',
    'Urban Flooding', 'High',
    'Multi-lane stormwater accumulation impacting transit flow and vehicle safety.',
    'Avoid low-lying lanes, check storm drain inlets for debris, and notify dewatering crew.',
    0.88, 76, NULL, TRUE
  ),
  (
    'DEMO: Three-Day Supply Interruption in Block 14',
    'Households along three residential lanes report zero piped water pressure since Tuesday morning; elders and families require temporary tanker coordination.',
    'Water Shortage', 'High', 'Assigned',
    24.9228, 67.0581, 'Block 14, Federal B Area', 'Federal B Area',
    'Water Shortage', 'High',
    'Extended multi-street disruption affecting residential households without piped supply.',
    'Verify valve schedule with local distribution office and queue community tanker request.',
    0.86, 72, 'Tanker Coordination Desk', TRUE
  ),
  (
    'DEMO: Discolored Tap Water Reported in North Nazimabad',
    'Residents noticed pale brown tint and earthy odor after line pressure resumed late evening. Samples await formal water quality inspection.',
    'Contaminated Water', 'Critical', 'Reported',
    24.9401, 67.0398, 'Block H, near Hyderi Market Road', 'North Nazimabad',
    'Contaminated Water', 'Critical',
    'Potential contamination event following pipeline depressurization.',
    'Advise residents to boil or avoid drinking unverified tap water until tested.',
    0.90, 84, NULL, TRUE
  ),
  (
    'DEMO: Community Tanker Needed for Korangi Sector 32',
    'Approximately 28 households sharing a narrow lane request coordinated potable water delivery while underground repair work continues nearby.',
    'Water Tanker Requirement', 'Medium', 'Reported',
    24.8328, 67.1524, 'Sector 32-B, Korangi Industrial Edge', 'Korangi',
    'Water Tanker Requirement', 'Medium',
    'Short-term potable water delivery request for affected residential cluster.',
    'Confirm street access clearance and log tanker dispatch slot.',
    0.81, 56, NULL, TRUE
  ),
  (
    'DEMO: Resolved Curbside Leak in Clifton Block 5',
    'Minor distribution pipe joint seepage reported near the park corner. Crew completed gasket replacement and restored pavement level.',
    'Water Leakage', 'Low', 'Resolved',
    24.8138, 67.0300, 'Block 5, near Boating Basin Park', 'Clifton',
    'Water Leakage', 'Low',
    'Localized joint seepage now sealed and inspected.',
    'No further action required; monitor joint during next pressure cycle.',
    0.87, 28, 'Zone South Maintenance', TRUE
  );

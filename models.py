class GameState:
    def __init__(self):
        self.week = 1
        self.water_credits = 100
        self.money = 1000
        self.score = 0
        
        # Simple farm with 3 parcels
        self.parcels = [
            {
                'id': 1,
                'name': 'North Field',
                'crop_type': 'wheat',
                'ndvi': 0.6,
                'soil_type': 'loam',
                'coordinates': [[100, 100], [200, 100], [200, 200], [100, 200]]
            },
            {
                'id': 2, 
                'name': 'South Field',
                'crop_type': 'corn',
                'ndvi': 0.5,
                'soil_type': 'clay',
                'coordinates': [[100, 300], [200, 300], [200, 400], [100, 400]]
            },
            {
                'id': 3,
                'name': 'East Field', 
                'crop_type': 'soybean',
                'ndvi': 0.7,
                'soil_type': 'sandy',
                'coordinates': [[300, 200], [400, 200], [400, 300], [300, 300]]
            }
        ]
        
        self.weather = self.generate_weather()
    
    def generate_weather(self):
        import random
        seasons = ['spring', 'summer', 'fall', 'winter']
        return {
            'season': seasons[(self.week - 1) % 4],
            'precipitation': random.randint(10, 50),
            'temperature': random.randint(10, 30),
            'description': 'Moderate conditions'
        }
    
    def to_dict(self):
        return {
            'week': self.week,
            'water_credits': self.water_credits,
            'money': self.money,
            'score': self.score,
            'parcels': self.parcels,
            'weather': self.weather
        }
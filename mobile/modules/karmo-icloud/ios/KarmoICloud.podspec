Pod::Spec.new do |s|
  s.name           = 'KarmoICloud'
  s.version        = '1.0.0'
  s.summary        = 'Saves Karmo Workout data to the user’s private iCloud (CloudKit) database'
  s.author         = 'Karmo'
  s.homepage       = 'https://github.com/zyzou8/karmo_workout'
  s.license        = { :type => 'Proprietary' }
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'CloudKit'
  s.source_files   = '**/*.{h,m,swift}'
end

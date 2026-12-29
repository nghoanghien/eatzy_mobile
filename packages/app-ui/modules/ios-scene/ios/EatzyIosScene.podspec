Pod::Spec.new do |s|
  s.name           = 'EatzyIosScene'
  s.version        = '1.0.0'
  s.summary        = 'Lets an app of React Native 0.76 start on iOS 27'
  s.license        = 'UNLICENSED'
  s.author         = 'Eatzy'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.4'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = '**/*.swift'
end
